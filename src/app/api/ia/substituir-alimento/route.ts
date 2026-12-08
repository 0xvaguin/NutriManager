import { NextResponse, type NextRequest } from 'next/server'
import {
  GroqConfigError,
  substituirAlimentoComIa,
  substituirAlimentoInputSchema,
  verificarRateLimitIa,
} from '@/lib/ai/groq'
import { detalhesZod, requireApiUser } from '@/lib/supabase/api'

export const dynamic = 'force-dynamic'

/**
 * POST /api/ia/substituir-alimento
 *
 * Gera 3 substituições nutricionalmente equivalentes para um alimento via Groq AI.
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const limit = verificarRateLimitIa(auth.userId)
  if (!limit.ok) {
    return NextResponse.json(
      { error: limit.message },
      {
        status: 429,
        headers: { 'Retry-After': String(limit.retryAfterSec) },
      },
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição inválido: envie um JSON válido.' },
      { status: 400 },
    )
  }

  const parsed = substituirAlimentoInputSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados inválidos para sugerir substituição de alimento.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  try {
    const substituicao = await substituirAlimentoComIa(parsed.data)
    return NextResponse.json({ substituicao })
  } catch (error) {
    if (error instanceof GroqConfigError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }

    console.error('[POST /api/ia/substituir-alimento]', error)
    const message =
      error instanceof Error && error.message
        ? error.message
        : 'Não foi possível gerar substituições de alimento com a IA.'

    return NextResponse.json({ error: message }, { status: 502 })
  }
}
