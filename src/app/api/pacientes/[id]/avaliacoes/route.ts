import { NextResponse, type NextRequest } from 'next/server'
import { calcularAvaliacaoPaciente } from '@/lib/pacientes/calculo'
import { listarAvaliacoes, obterPaciente } from '@/lib/pacientes/data'
import { avaliacaoInputSchema, idUuidSchema } from '@/lib/pacientes/schemas'
import { detalhesZod, requireApiUser } from '@/lib/supabase/api'

export const dynamic = 'force-dynamic'

interface RouteContext {
  params: Promise<{ id: string }>
}

/** Valida o `id` da rota antes de chegar ao Postgres (evita 500 em UUID malformado). */
function validarIdPaciente(id: string): NextResponse | null {
  const parsed = idUuidSchema.safeParse(id)
  if (parsed.success) return null

  return NextResponse.json(
    {
      error: 'Identificador de paciente inválido.',
      detalhes: detalhesZod(parsed.error),
    },
    { status: 400 },
  )
}

/** GET /api/pacientes/[id]/avaliacoes — histórico antropométrico. */
export async function GET(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { id } = await params
  const idInvalido = validarIdPaciente(id)
  if (idInvalido) return idInvalido

  try {
    const paciente = await obterPaciente(auth.supabase, id)
    if (!paciente) {
      return NextResponse.json(
        { error: 'Paciente não encontrado.' },
        { status: 404 },
      )
    }

    const avaliacoes = await listarAvaliacoes(auth.supabase, id)

    return NextResponse.json({ avaliacoes, total: avaliacoes.length })
  } catch (error) {
    console.error('[GET /api/pacientes/[id]/avaliacoes]', error)
    return NextResponse.json(
      { error: 'Não foi possível listar as avaliações do paciente.' },
      { status: 500 },
    )
  }
}

/**
 * POST /api/pacientes/[id]/avaliacoes
 *
 * Registra uma nova avaliação antropométrica recalculando IMC, TMB, GET,
 * meta calórica, macronutrientes, fibras e hidratação no servidor.
 */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { id } = await params
  const idInvalido = validarIdPaciente(id)
  if (idInvalido) return idInvalido

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição inválido: envie um JSON válido.' },
      { status: 400 },
    )
  }

  const parsed = avaliacaoInputSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados da avaliação inválidos.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  try {
    const paciente = await obterPaciente(auth.supabase, id)
    if (!paciente) {
      return NextResponse.json(
        { error: 'Paciente não encontrado.' },
        { status: 404 },
      )
    }

    const calculo = calcularAvaliacaoPaciente(paciente, parsed.data)

    const { data, error } = await auth.supabase
      .from('avaliacoes')
      .insert({ ...calculo.dados, paciente_id: paciente.id })
      .select('*')
      .single()

    if (error || !data) {
      console.error('[POST /api/pacientes/[id]/avaliacoes]', error)
      return NextResponse.json(
        { error: 'Não foi possível registrar a avaliação.' },
        { status: 500 },
      )
    }

    return NextResponse.json({ avaliacao: data }, { status: 201 })
  } catch (error) {
    console.error('[POST /api/pacientes/[id]/avaliacoes]', error)
    return NextResponse.json(
      { error: 'Não foi possível registrar a avaliação.' },
      { status: 500 },
    )
  }
}
