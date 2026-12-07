import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { calcularNutricao } from '@/lib/nutrition/calculations'

export const dynamic = 'force-dynamic'

const percentualMacrosSchema = z
  .object({
    proteina: z.coerce.number().min(0).max(100),
    carboidrato: z.coerce.number().min(0).max(100),
    gordura: z.coerce.number().min(0).max(100),
  })
  .refine(
    (value) =>
      Math.abs(value.proteina + value.carboidrato + value.gordura - 100) <= 0.5,
    {
      message:
        'A soma dos percentuais de proteína, carboidrato e gordura deve ser 100%.',
    },
  )

const calculoNutricionalSchema = z.object({
  peso_kg: z.coerce.number().min(20).max(500),
  altura_cm: z.coerce.number().min(50).max(280),
  idade: z.coerce.number().int().min(0).max(120),
  sexo: z.enum(['masculino', 'feminino']),
  objetivo: z.enum([
    'emagrecimento',
    'hipertrofia',
    'manutencao',
    'reeducacao_alimentar',
    'performance',
  ]),
  nivel_atividade: z.enum([
    'sedentario',
    'leve',
    'moderado',
    'intenso',
    'muito_intenso',
  ]),
  formula: z.enum(['mifflin_st_jeor', 'harris_benedict']).optional(),
  ajuste_calorico_kcal: z.coerce.number().min(-2000).max(2000).optional(),
  percentual_macros: percentualMacrosSchema.optional(),
})

/**
 * POST /api/calculos/nutricional
 *
 * Valida a entrada com Zod e devolve IMC/classificação, TMB pelas duas
 * fórmulas, GET, meta calórica, macronutrientes, fibras e hidratação.
 */
export async function POST(request: NextRequest) {
  let body: unknown

  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição inválido: envie um JSON válido.' },
      { status: 400 },
    )
  }

  const parsed = calculoNutricionalSchema.safeParse(body)

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados inválidos para o cálculo nutricional.',
        detalhes: parsed.error.issues.map((issue) => ({
          campo: issue.path.join('.'),
          mensagem: issue.message,
        })),
      },
      { status: 400 },
    )
  }

  try {
    const resultado = calcularNutricao(parsed.data)
    return NextResponse.json({ resultado })
  } catch (error) {
    console.error('[POST /api/calculos/nutricional]', error)
    return NextResponse.json(
      { error: 'Não foi possível realizar o cálculo nutricional.' },
      { status: 500 },
    )
  }
}
