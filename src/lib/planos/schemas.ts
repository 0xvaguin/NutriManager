import { z } from 'zod'
import { dataISOSchema, idUuidSchema } from '@/lib/pacientes/schemas'

export const STATUS_PLANO = ['rascunho', 'ativo', 'arquivado'] as const

export const substituicaoItemSchema = z.object({
  alimento_nome: z
    .string()
    .trim()
    .min(1, 'Informe o nome do alimento substituto.')
    .max(200),
  quantidade_g: z
    .number()
    .positive('A quantidade substituta deve ser maior que zero.'),
  medida_caseira: z.string().trim().max(160).optional(),
  motivo_equivalencia: z.string().trim().max(300).optional(),
})

export const refeicaoItemInputSchema = z.object({
  taco_id: z.string().trim().max(120).nullable().optional(),
  alimento_nome: z
    .string()
    .trim()
    .min(1, 'Informe o nome do alimento.')
    .max(200),
  categoria_taco: z.string().trim().max(120).nullable().optional(),
  quantidade_g: z
    .number()
    .positive('A quantidade em gramas deve ser maior que zero.'),
  medida_caseira: z.string().trim().max(160).nullable().optional(),
  calorias_kcal: z.number().min(0, 'As calorias não podem ser negativas.'),
  proteina_g: z.number().min(0, 'A proteína não pode ser negativa.'),
  carboidrato_g: z.number().min(0, 'O carboidrato não pode ser negativo.'),
  gordura_g: z.number().min(0, 'A gordura não pode ser negativa.'),
  fibra_g: z.number().min(0, 'A fibra não pode ser negativa.').default(0),
  substituicoes: z.array(substituicaoItemSchema).default([]),
  ordem: z.number().int().min(0).optional(),
})

export const refeicaoInputSchema = z.object({
  id: z.string().trim().min(1).optional(),
  nome: z.string().trim().min(1, 'Informe o nome da refeição.').max(120),
  horario: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, 'O horário deve estar no formato HH:MM.')
    .default('08:00'),
  ordem: z.number().int().min(0).optional(),
  observacoes: z.string().trim().max(2000).nullable().optional(),
  itens: z.array(refeicaoItemInputSchema).default([]),
})

export const criarPlanoSchema = z.object({
  paciente_id: idUuidSchema,
  avaliacao_id: idUuidSchema.nullable().optional(),
  titulo: z
    .string()
    .trim()
    .min(2, 'O título deve ter pelo menos 2 caracteres.')
    .max(160),
  descricao: z.string().trim().max(2000).nullable().optional(),
  status: z.enum(STATUS_PLANO).default('rascunho'),
  data_inicio: dataISOSchema.nullable().optional(),
  data_fim: dataISOSchema.nullable().optional(),
  meta_calorica_kcal: z
    .number()
    .int('A meta calórica deve ser um número inteiro.')
    .positive('A meta calórica deve ser maior que zero.'),
  meta_proteina_g: z
    .number()
    .positive('A meta de proteína deve ser maior que zero.'),
  meta_carboidrato_g: z
    .number()
    .positive('A meta de carboidrato deve ser maior que zero.'),
  meta_gordura_g: z
    .number()
    .positive('A meta de gordura deve ser maior que zero.'),
  meta_fibra_g: z
    .number()
    .min(0, 'A meta de fibra deve ser zero ou positiva.')
    .default(25),
  orientacoes_gerais: z.string().trim().max(4000).nullable().optional(),
  gerado_por_ia: z.boolean().default(false),
  refeicoes: z.array(refeicaoInputSchema).optional(),
  criar_refeicoes_padrao: z.boolean().optional().default(false),
})

export const atualizarPlanoSchema = z.object({
  titulo: z
    .string()
    .trim()
    .min(2, 'O título deve ter pelo menos 2 caracteres.')
    .max(160)
    .optional(),
  descricao: z.string().trim().max(2000).nullable().optional(),
  status: z.enum(STATUS_PLANO).optional(),
  data_inicio: dataISOSchema.nullable().optional(),
  data_fim: dataISOSchema.nullable().optional(),
  meta_calorica_kcal: z
    .number()
    .int('A meta calórica deve ser um número inteiro.')
    .positive('A meta calórica deve ser maior que zero.')
    .optional(),
  meta_proteina_g: z
    .number()
    .positive('A meta de proteína deve ser maior que zero.')
    .optional(),
  meta_carboidrato_g: z
    .number()
    .positive('A meta de carboidrato deve ser maior que zero.')
    .optional(),
  meta_gordura_g: z
    .number()
    .positive('A meta de gordura deve ser maior que zero.')
    .optional(),
  meta_fibra_g: z
    .number()
    .min(0, 'A meta de fibra deve ser zero ou positiva.')
    .optional(),
  orientacoes_gerais: z.string().trim().max(4000).nullable().optional(),
  gerado_por_ia: z.boolean().optional(),
  refeicoes: z.array(refeicaoInputSchema).optional(),
})

export const filtroPlanosSchema = z.object({
  status: z.enum(STATUS_PLANO).optional(),
  paciente_id: idUuidSchema.optional(),
  q: z.string().trim().max(120).optional(),
})

export type SubstituicaoItemInput = z.infer<typeof substituicaoItemSchema>
export type RefeicaoItemInput = z.infer<typeof refeicaoItemInputSchema>
export type RefeicaoInput = z.infer<typeof refeicaoInputSchema>
export type CriarPlanoInput = z.infer<typeof criarPlanoSchema>
export type AtualizarPlanoInput = z.infer<typeof atualizarPlanoSchema>
export type FiltroPlanosInput = z.infer<typeof filtroPlanosSchema>
