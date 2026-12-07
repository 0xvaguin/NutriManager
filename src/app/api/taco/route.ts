import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { buscarAlimentosTaco } from '@/lib/taco/client'

export const dynamic = 'force-dynamic'

const buscaTacoSchema = z.object({
  q: z.string().trim().max(120).optional(),
  categoria: z.string().trim().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
})

/**
 * GET /api/taco?q=&categoria=&limit=
 *
 * Busca alimentos da Tabela TACO 4ª edição. Consulta a API externa quando
 * `TACO_API_URL` está configurada e cai automaticamente no catálogo local.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl

  const parsed = buscaTacoSchema.safeParse({
    q: searchParams.get('q') ?? undefined,
    categoria: searchParams.get('categoria') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Parâmetros de busca inválidos para a Tabela TACO.',
        detalhes: parsed.error.issues.map((issue) => ({
          campo: issue.path.join('.'),
          mensagem: issue.message,
        })),
      },
      { status: 400 },
    )
  }

  try {
    const resultado = await buscarAlimentosTaco(parsed.data)

    return NextResponse.json({
      foods: resultado.foods,
      total: resultado.total,
      source: resultado.source,
      categorias: resultado.categorias,
    })
  } catch (error) {
    console.error('[GET /api/taco]', error)
    return NextResponse.json(
      { error: 'Não foi possível buscar os alimentos da Tabela TACO.' },
      { status: 500 },
    )
  }
}
