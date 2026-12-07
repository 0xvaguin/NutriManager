import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Combina classes condicionais resolvendo conflitos do Tailwind. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs))
}

/** Remove diacríticos (acentos) de um texto — usado na busca TACO. */
export function removeAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

/** Normaliza um termo de busca: minúsculas, sem acentos e sem espaços extras. */
export function normalizeSearchTerm(value: string): string {
  return removeAccents(value)
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Converte um valor de data em `Date`.
 *
 * Strings `YYYY-MM-DD` são interpretadas como data local (evita o deslocamento
 * de fuso que faria `1990-05-15` aparecer como 14/05 no Brasil).
 */
export function parseDateValue(value: string | Date): Date {
  if (value instanceof Date) return value

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim())
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }

  return new Date(value)
}

/** Formata data em `DD/MM/AAAA` (pt-BR). */
export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—'

  const date = parseDateValue(value)
  if (Number.isNaN(date.getTime())) return '—'

  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date)
}

/** Formata data e hora em `DD/MM/AAAA às HH:mm` (pt-BR). */
export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—'

  const date = parseDateValue(value)
  if (Number.isNaN(date.getTime())) return '—'

  const data = formatDate(date)
  const hora = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)

  return `${data} às ${hora}`
}

/** Formata número com casas decimais e separador decimal pt-BR. */
export function formatNumber(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'

  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

/** Formata valor inteiro com separador de milhar pt-BR. */
export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'

  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(value)
}

/** Formata percentual com uma casa decimal. */
export function formatPercentage(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return `${formatNumber(value, digits)}%`
}

/** Formata energia em kcal. */
export function formatKcal(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return '—'
  return `${formatInteger(value)} kcal`
}

/** Calcula idade exata em anos entre a data de nascimento e a data de referência. */
export function calculateAge(
  birthDate: string | Date | null | undefined,
  referenceDate: string | Date = new Date(),
): number {
  if (!birthDate) return 0

  const birth = parseDateValue(birthDate)
  const reference = parseDateValue(referenceDate)

  if (Number.isNaN(birth.getTime()) || Number.isNaN(reference.getTime())) return 0

  let age = reference.getFullYear() - birth.getFullYear()
  const monthDiff = reference.getMonth() - birth.getMonth()

  if (monthDiff < 0 || (monthDiff === 0 && reference.getDate() < birth.getDate())) {
    age -= 1
  }

  return Math.max(age, 0)
}

/** Extrai iniciais de um nome (até 2 letras). */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'

  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''

  return `${first}${last}`.toUpperCase()
}

/** Gera slug ASCII seguro para nomes de arquivo. */
export function slugify(value: string): string {
  return normalizeSearchTerm(value)
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

/** Retorna a data de hoje em ISO `YYYY-MM-DD` (fuso local). */
export function todayISO(): string {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60_000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

/** Capitaliza a primeira letra de um texto. */
export function capitalize(value: string): string {
  if (!value) return value
  return value.charAt(0).toUpperCase() + value.slice(1)
}

/** Limita um número entre mínimo e máximo. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
