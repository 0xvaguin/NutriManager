import { NextResponse, type NextRequest } from 'next/server'
import { calcularAvaliacaoPaciente } from '@/lib/pacientes/calculo'
import { listarPacientes } from '@/lib/pacientes/data'
import {
  criarPacienteSchema,
  filtroPacientesSchema,
} from '@/lib/pacientes/schemas'
import { detalhesZod, requireApiUser } from '@/lib/supabase/api'
import type { Paciente, PacienteInsert } from '@/types/database'

export const dynamic = 'force-dynamic'

/**
 * GET /api/pacientes?q=&status=&limit=
 *
 * Lista os pacientes da nutricionista autenticada com a última avaliação.
 */
export async function GET(request: NextRequest) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { searchParams } = request.nextUrl
  const parsed = filtroPacientesSchema.safeParse({
    q: searchParams.get('q') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Parâmetros de filtro inválidos.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  try {
    const pacientes = await listarPacientes(auth.supabase, {
      busca: parsed.data.q,
      status: parsed.data.status,
      limite: parsed.data.limit,
    })

    return NextResponse.json({ pacientes, total: pacientes.length })
  } catch (error) {
    console.error('[GET /api/pacientes]', error)
    return NextResponse.json(
      { error: 'Não foi possível listar os pacientes.' },
      { status: 500 },
    )
  }
}

/**
 * POST /api/pacientes
 *
 * Cria um paciente e, opcionalmente, registra a avaliação inicial já
 * recalculada pelo motor clínico.
 */
export async function POST(request: NextRequest) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json(
      { error: 'Corpo da requisição inválido: envie um JSON válido.' },
      { status: 400 },
    )
  }

  const parsed = criarPacienteSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados do paciente inválidos.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  const { avaliacao_inicial, ...dados } = parsed.data

  const novoPaciente: PacienteInsert = {
    nutricionista_id: auth.userId,
    nome: dados.nome,
    email: dados.email ?? null,
    telefone: dados.telefone ?? null,
    data_nascimento: dados.data_nascimento,
    sexo: dados.sexo,
    objetivo: dados.objetivo,
    nivel_atividade: dados.nivel_atividade,
    restricoes_alimentares: dados.restricoes_alimentares,
    alergias: dados.alergias,
    preferencias: dados.preferencias ?? null,
    observacoes_clinicas: dados.observacoes_clinicas ?? null,
    status: dados.status,
  }

  try {
    const { data: pacienteData, error: erroPaciente } = await auth.supabase
      .from('pacientes')
      .insert(novoPaciente)
      .select('*')
      .single()

    if (erroPaciente || !pacienteData) {
      console.error('[POST /api/pacientes] paciente', erroPaciente)
      return NextResponse.json(
        { error: 'Não foi possível cadastrar o paciente.' },
        { status: 500 },
      )
    }

    const paciente = pacienteData as Paciente

    if (!avaliacao_inicial) {
      return NextResponse.json({ paciente, avaliacao: null }, { status: 201 })
    }

    const calculo = calcularAvaliacaoPaciente(paciente, avaliacao_inicial)

    const { data: avaliacaoData, error: erroAvaliacao } = await auth.supabase
      .from('avaliacoes')
      .insert({ ...calculo.dados, paciente_id: paciente.id })
      .select('*')
      .single()

    if (erroAvaliacao || !avaliacaoData) {
      console.error('[POST /api/pacientes] avaliacao', erroAvaliacao)

      // Evita prontuário sem a avaliação inicial prometida ao usuário.
      await auth.supabase.from('pacientes').delete().eq('id', paciente.id)

      return NextResponse.json(
        {
          error:
            'Não foi possível concluir o cadastro: a avaliação inicial falhou e o paciente não foi salvo.',
        },
        { status: 500 },
      )
    }

    return NextResponse.json(
      { paciente, avaliacao: avaliacaoData },
      { status: 201 },
    )
  } catch (error) {
    console.error('[POST /api/pacientes]', error)
    return NextResponse.json(
      { error: 'Não foi possível cadastrar o paciente.' },
      { status: 500 },
    )
  }
}
