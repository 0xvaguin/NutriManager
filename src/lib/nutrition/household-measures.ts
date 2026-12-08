/**
 * Medidas caseiras e conversões para gramas — módulo puro.
 */

import { round1 } from '@/lib/nutrition/calculations'
import { normalizeSearchTerm } from '@/lib/utils'

export interface MedidaCaseiraOption {
  id: string
  label: string
  singular: string
  plural: string
  gramas: number
}

interface MedidaBase {
  singular: string
  plural: string
  gramas: number
}

const PLURAIS_CONHECIDOS: Record<string, string> = {
  'colher de sopa': 'colheres de sopa',
  'colher de cha': 'colheres de chá',
  'colher de sobremesa': 'colheres de sobremesa',
  'colher de cafe': 'colheres de café',
  porcao: 'porções',
  'file medio': 'filés médios',
  'bife medio': 'bifes médios',
  'cacho pequeno': 'cachos pequenos',
  file: 'filés',
}

const CATEGORIA_FALLBACK: Record<string, MedidaBase> = {
  'cereais e derivados': { singular: 'colher de sopa', plural: 'colheres de sopa', gramas: 25 },
  'paes e tuberculos': { singular: 'unidade', plural: 'unidades', gramas: 50 },
  leguminosas: { singular: 'concha', plural: 'conchas', gramas: 100 },
  'carnes e ovos': { singular: 'filé', plural: 'filés', gramas: 120 },
  laticinios: { singular: 'porção', plural: 'porções', gramas: 150 },
  frutas: { singular: 'unidade', plural: 'unidades', gramas: 120 },
  'verduras e legumes': { singular: 'colher de sopa', plural: 'colheres de sopa', gramas: 25 },
  'gorduras e oleaginosas': { singular: 'colher de chá', plural: 'colheres de chá', gramas: 5 },
}

const FALLBACK_PADRAO: MedidaBase = {
  singular: 'porção',
  plural: 'porções',
  gramas: 100,
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value
}

function pluralizarMedida(singular: string): string {
  const normalized = normalizeSearchTerm(singular)
  if (PLURAIS_CONHECIDOS[normalized]) return PLURAIS_CONHECIDOS[normalized]

  const trimmed = singular.trim()
  if (!trimmed || trimmed.endsWith('s')) return trimmed
  if (trimmed.endsWith('ão')) return `${trimmed.slice(0, -2)}ões`
  if (/[rz]$/i.test(trimmed)) return `${trimmed}es`
  return `${trimmed}s`
}

function criarOption(base: MedidaBase): MedidaCaseiraOption {
  const gramas = round1(base.gramas)
  const slug = normalizeSearchTerm(base.singular).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
  return {
    id: `${slug}_${gramas}`,
    label: `${capitalize(base.singular)} (${gramas}g)`,
    singular: base.singular,
    plural: base.plural,
    gramas,
  }
}

function hasWord(textoLimpo: string, ...palavras: string[]): boolean {
  return palavras.some((palavra) => new RegExp(`\\b${palavra}\\b`).test(textoLimpo))
}

function matchRegrasPorNome(alimentoNome: string): MedidaBase[] {
  const texto = normalizeSearchTerm(alimentoNome)
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  if (!texto) return []

  if (hasWord(texto, 'ovo', 'ovos')) {
    return [{ singular: 'unidade', plural: 'unidades', gramas: 50 }]
  }
  if (hasWord(texto, 'pao') && hasWord(texto, 'frances')) {
    return [{ singular: 'unidade', plural: 'unidades', gramas: 50 }]
  }
  if (hasWord(texto, 'pao', 'paes')) {
    return [{ singular: 'fatia', plural: 'fatias', gramas: 25 }]
  }
  if (hasWord(texto, 'banana', 'bananas')) {
    return [{ singular: 'unidade', plural: 'unidades', gramas: 100 }]
  }
  if (hasWord(texto, 'maca', 'macas')) {
    return [{ singular: 'unidade', plural: 'unidades', gramas: 130 }]
  }
  if (hasWord(texto, 'arroz')) {
    return [{ singular: 'colher de sopa', plural: 'colheres de sopa', gramas: 25 }]
  }
  if (hasWord(texto, 'aveia')) {
    return [{ singular: 'colher de sopa', plural: 'colheres de sopa', gramas: 15 }]
  }
  if (hasWord(texto, 'feijao', 'feijoes')) {
    return [
      { singular: 'colher de sopa', plural: 'colheres de sopa', gramas: 20 },
      { singular: 'concha', plural: 'conchas', gramas: 120 },
    ]
  }
  if (
    hasWord(
      texto,
      'frango',
      'carne',
      'carnes',
      'patinho',
      'alcatra',
      'peixe',
      'peixes',
      'tilapia',
      'salmao',
      'atum',
      'sardinha',
      'sardinhas',
      'file',
      'files',
      'contrafile',
    )
  ) {
    return [{ singular: 'filé', plural: 'filés', gramas: 120 }]
  }
  if (hasWord(texto, 'azeite')) {
    return [{ singular: 'colher de chá', plural: 'colheres de chá', gramas: 5 }]
  }
  if (hasWord(texto, 'queijo', 'queijos', 'mussarela', 'ricota', 'cottage')) {
    return [{ singular: 'fatia', plural: 'fatias', gramas: 30 }]
  }
  if (hasWord(texto, 'iogurte', 'iogurtes')) {
    return [{ singular: 'pote', plural: 'potes', gramas: 170 }]
  }
  if (hasWord(texto, 'leite', 'suco', 'sucos')) {
    return [{ singular: 'copo', plural: 'copos', gramas: 200 }]
  }
  if (hasWord(texto, 'castanha', 'castanhas')) {
    return [{ singular: 'unidade', plural: 'unidades', gramas: 5 }]
  }

  return []
}

export function obterMedidasCaseiras(
  alimentoNome: string,
  categoriaTaco?: string | null,
  medidaPadrao?: { label?: string | null; gramas?: number | null },
): MedidaCaseiraOption[] {
  const options = matchRegrasPorNome(alimentoNome).map(criarOption)

  const labelPadrao = medidaPadrao?.label?.trim()
  const gramasPadrao = medidaPadrao?.gramas
  if (labelPadrao && typeof gramasPadrao === 'number' && Number.isFinite(gramasPadrao) && gramasPadrao > 0) {
    const singularNorm = normalizeSearchTerm(labelPadrao)
    const gramasNorm = round1(gramasPadrao)
    const duplicada = options.some(
      (opt) => opt.gramas === gramasNorm || normalizeSearchTerm(opt.singular) === singularNorm,
    )
    if (!duplicada) {
      const singular = labelPadrao.toLowerCase() === labelPadrao ? labelPadrao : labelPadrao.charAt(0).toLowerCase() + labelPadrao.slice(1)
      options.push(
        criarOption({
          singular,
          plural: pluralizarMedida(singular),
          gramas: gramasNorm,
        }),
      )
    }
  }

  if (options.length === 0) {
    const categoriaNorm = categoriaTaco ? normalizeSearchTerm(categoriaTaco) : ''
    options.push(criarOption(CATEGORIA_FALLBACK[categoriaNorm] ?? FALLBACK_PADRAO))
  }

  return options
}

export function formatarMedidaCaseira(
  quantidadeMedida: number,
  option: Pick<MedidaCaseiraOption, 'singular' | 'plural'>,
): string {
  const qtd = Number.isFinite(quantidadeMedida) && quantidadeMedida > 0 ? round1(quantidadeMedida) : 0
  const qtdTexto = Number.isInteger(qtd) ? String(qtd) : String(qtd).replace('.', ',')
  const unidade = qtd > 1 ? option.plural : option.singular
  return `${qtdTexto} ${unidade}`
}

export function converterMedidaParaGramas(quantidadeMedida: number, gramasPorUnidade: number): number {
  if (
    !Number.isFinite(quantidadeMedida) ||
    !Number.isFinite(gramasPorUnidade) ||
    quantidadeMedida <= 0 ||
    gramasPorUnidade <= 0
  ) {
    return 0
  }
  return round1(quantidadeMedida * gramasPorUnidade)
}

export function detectarMedidaDaString(
  medidaAtual: string | null | undefined,
  opcoes: MedidaCaseiraOption[],
): { option: MedidaCaseiraOption; quantidade: number } | null {
  if (!medidaAtual) return null
  const match = /^(\d+(?:[.,]\d+)?)\s+(.+)$/.exec(medidaAtual.trim())
  if (!match) return null

  const quantidade = Number(match[1].replace(',', '.'))
  if (!Number.isFinite(quantidade) || quantidade <= 0) return null

  const unidadeNorm = normalizeSearchTerm(match[2])
  const option = opcoes.find(
    (opt) =>
      normalizeSearchTerm(opt.singular) === unidadeNorm ||
      normalizeSearchTerm(opt.plural) === unidadeNorm,
  )

  return option ? { option, quantidade } : null
}
