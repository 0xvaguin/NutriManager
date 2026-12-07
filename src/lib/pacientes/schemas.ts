import { z } from 'zod'

/**
 * Schemas Zod compartilhados entre as rotas de API e os formulários client.
 *
 * Centralizar aqui garante que a validação do servidor e a validação otimista
 * do cliente usem exatamente as mesmas regras clínicas.
 */

export const OBJETIVOS = [
  'emagrecimento',
  'hipertrofia',
  'manutencao',
  'reeducacao_alimentar',
  'performance',
] as const

export const NIVEIS_ATIVIDADE = [
  'sedentario',
  'leve',
  'moderado',
  'intenso',
  'muito_intenso',
] as const

export const SEXOS = ['masculino', 'feminino'] as const

export const FORMULAS_TMB = ['mifflin_st_jeor', 'harris_benedict'] as const

export const STATUS_PACIENTE = ['ativo', 'inativo'] as const

function dataISOValida(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false

  const [ano, mes, dia] = value.split('-').map(Number)
  const data = new Date(Date.UTC(ano, mes - 1, dia))

  return (
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia
  )
}

/** Data no formato `AAAA-MM-DD` e calendário válido. */
export const dataISOSchema = z
  .string()
  .trim()
  .refine(dataISOValida, 'Informe uma data válida no formato AAAA-MM-DD.')

/**
 * Identificador de rota no formato UUID aceito pelo Postgres.
 *
 * Não usa `z.string().uuid()` porque ele exige versão/variante RFC 4122 e
 * rejeitaria ids válidos para o banco (ex.: `00000000-...`).
 */
export const idUuidSchema = z
  .string()
  .trim()
  .regex(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    'Identificador inválido.',
  )

/**
 * Normaliza números digitados em pt-BR: aceita `72,4`, `72.4` e strings
 * vazias (tratadas como campo não informado).
 */
const normalizarNumero = (value: unknown) => {
  if (typeof value === 'string') {
    const limpo = value.trim().replace(',', '.')
    return limpo === '' ? undefined : limpo
  }
  if (value === null) return undefined
  return value
}

/** Campo de texto opcional: string vazia vira `null` (limpa o valor na edição). */
const vazioParaNull = (value: unknown) =>
  value === '' || value === undefined ? (value === '' ? null : undefined) : value

const textoOpcional = (max: number) =>
  z.preprocess(vazioParaNull, z.string().trim().max(max).nullable().optional())

const numeroOpcional = (min: number, max: number, mensagem: string) =>
  z.preprocess(
    normalizarNumero,
    z.coerce.number().min(min, mensagem).max(max, mensagem).optional(),
  )

const emailOpcional = z.preprocess(
  vazioParaNull,
  z.string().trim().email('Informe um e-mail válido.').max(160).nullable().optional(),
)

const listaTextoSchema = z.array(z.string().trim().min(1).max(80)).max(50)

/* =========================================================
   AVALIAÇÃO ANTROPOMÉTRICA
   ========================================================= */

export const avaliacaoInputSchema = z.object({
  data_avaliacao: dataISOSchema.optional(),
  peso_kg: z.preprocess(
    normalizarNumero,
    z.coerce
      .number()
      .min(20, 'O peso deve ser de no mínimo 20 kg.')
      .max(500, 'O peso deve ser de no máximo 500 kg.'),
  ),
  altura_cm: z.preprocess(
    normalizarNumero,
    z.coerce
      .number()
      .min(50, 'A altura deve ser de no mínimo 50 cm.')
      .max(280, 'A altura deve ser de no máximo 280 cm.'),
  ),
  circunferencia_cintura_cm: numeroOpcional(
    20,
    250,
    'A circunferência da cintura deve ficar entre 20 e 250 cm.',
  ),
  circunferencia_quadril_cm: numeroOpcional(
    20,
    250,
    'A circunferência do quadril deve ficar entre 20 e 250 cm.',
  ),
  percentual_gordura: numeroOpcional(
    2,
    70,
    'O percentual de gordura deve ficar entre 2% e 70%.',
  ),
  formula_tmb: z.enum(FORMULAS_TMB).optional(),
  ajuste_calorico_kcal: z.preprocess(
    normalizarNumero,
    z.coerce
      .number()
      .int('O ajuste calórico deve ser um número inteiro.')
      .min(-2000, 'O ajuste calórico mínimo é -2.000 kcal.')
      .max(2000, 'O ajuste calórico máximo é 2.000 kcal.')
      .optional(),
  ),
  observacoes: textoOpcional(2000),
})

export type AvaliacaoInput = z.infer<typeof avaliacaoInputSchema>

/* =========================================================
   PACIENTE
   ========================================================= */

const camposPaciente = {
  nome: z.string().trim().min(2, 'Informe o nome do paciente.').max(120),
  email: emailOpcional,
  telefone: z.preprocess(
    vazioParaNull,
    z.string().trim().max(40).nullable().optional(),
  ),
  data_nascimento: dataISOSchema,
  sexo: z.enum(SEXOS),
  objetivo: z.enum(OBJETIVOS),
  nivel_atividade: z.enum(NIVEIS_ATIVIDADE),
  restricoes_alimentares: listaTextoSchema,
  alergias: listaTextoSchema,
  preferencias: textoOpcional(2000),
  observacoes_clinicas: textoOpcional(4000),
  status: z.enum(STATUS_PACIENTE),
}

export const criarPacienteSchema = z.object({
  ...camposPaciente,
  objetivo: camposPaciente.objetivo.default('reeducacao_alimentar'),
  nivel_atividade: camposPaciente.nivel_atividade.default('moderado'),
  restricoes_alimentares: camposPaciente.restricoes_alimentares.default([]),
  alergias: camposPaciente.alergias.default([]),
  status: camposPaciente.status.default('ativo'),
  avaliacao_inicial: avaliacaoInputSchema.optional(),
})

export const atualizarPacienteSchema = z.object(camposPaciente).partial()

export type CriarPacienteInput = z.infer<typeof criarPacienteSchema>
export type AtualizarPacienteInput = z.infer<typeof atualizarPacienteSchema>

/** Lista de filtros aceitos por `GET /api/pacientes`. */
export const filtroPacientesSchema = z.object({
  q: z.string().trim().max(120).optional(),
  status: z.enum(STATUS_PACIENTE).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
})

export type FiltroPacientesInput = z.infer<typeof filtroPacientesSchema>
