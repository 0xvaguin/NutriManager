import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { buscarAlimentoTacoPorId } from '@/lib/taco/client'

export const dynamic = 'force-dynamic'

interface RouteContext {
  params: Promise<{ id: string }>
}

const idSchema = z.string().trim().min(1).max(120)

/**
 * GET /api/taco/[id]
 *
 * Retorna um alimento específico da Tabela TACO pelo seu identificador.
 */
export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params

    const parsed = idSchema.safeParse(id)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Identificador de alimento inválido.' },
        { status: 400 },
      )
    }

    const resultado = await buscarAlimentoTacoPorId(parsed.data)

    if (!resultado.food) {
      return NextResponse.json(
        { error: 'Alimento não encontrado na Tabela TACO.' },
        { status: 404 },
      )
    }

    return NextResponse.json({
      food: resultado.food,
      source: resultado.source,
    })
  } catch (error) {
    console.error('[GET /api/taco/[id]]', error)
    return NextResponse.json(
      { error: 'Não foi possível consultar o alimento na Tabela TACO.' },
      { status: 500 },
    )
  }
}
