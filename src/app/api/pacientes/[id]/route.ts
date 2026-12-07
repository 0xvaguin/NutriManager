import { NextResponse, type NextRequest } from 'next/server'
import {
  listarAvaliacoes,
  listarPlanosPaciente,
  obterPaciente,
} from '@/lib/pacientes/data'
import {
  atualizarPacienteSchema,
  idUuidSchema,
} from '@/lib/pacientes/schemas'
import { detalhesZod, requireApiUser } from '@/lib/supabase/api'
import type { Paciente, PacienteUpdate } from '@/types/database'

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

/** GET /api/pacientes/[id] — prontuário completo (dados, avaliações e planos). */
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

    const [avaliacoes, planos] = await Promise.all([
      listarAvaliacoes(auth.supabase, id),
      listarPlanosPaciente(auth.supabase, id),
    ])

    return NextResponse.json({ paciente, avaliacoes, planos })
  } catch (error) {
    console.error('[GET /api/pacientes/[id]]', error)
    return NextResponse.json(
      { error: 'Não foi possível carregar o prontuário do paciente.' },
      { status: 500 },
    )
  }
}

/** PATCH /api/pacientes/[id] — atualiza os dados cadastrais. */
export async function PATCH(request: NextRequest, { params }: RouteContext) {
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

  const parsed = atualizarPacienteSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados do paciente inválidos.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  const dados = parsed.data
  const atualizacao: PacienteUpdate = {}

  if (dados.nome !== undefined) atualizacao.nome = dados.nome
  if (dados.email !== undefined) atualizacao.email = dados.email
  if (dados.telefone !== undefined) atualizacao.telefone = dados.telefone
  if (dados.data_nascimento !== undefined)
    atualizacao.data_nascimento = dados.data_nascimento
  if (dados.sexo !== undefined) atualizacao.sexo = dados.sexo
  if (dados.objetivo !== undefined) atualizacao.objetivo = dados.objetivo
  if (dados.nivel_atividade !== undefined)
    atualizacao.nivel_atividade = dados.nivel_atividade
  if (dados.restricoes_alimentares !== undefined)
    atualizacao.restricoes_alimentares = dados.restricoes_alimentares
  if (dados.alergias !== undefined) atualizacao.alergias = dados.alergias
  if (dados.preferencias !== undefined)
    atualizacao.preferencias = dados.preferencias
  if (dados.observacoes_clinicas !== undefined)
    atualizacao.observacoes_clinicas = dados.observacoes_clinicas
  if (dados.status !== undefined) atualizacao.status = dados.status

  try {
    if (Object.keys(atualizacao).length === 0) {
      const paciente = await obterPaciente(auth.supabase, id)
      if (!paciente) {
        return NextResponse.json(
          { error: 'Paciente não encontrado.' },
          { status: 404 },
        )
      }
      return NextResponse.json({ paciente })
    }

    const { data, error } = await auth.supabase
      .from('pacientes')
      .update(atualizacao)
      .eq('id', id)
      .select('*')
      .maybeSingle()

    if (error) {
      console.error('[PATCH /api/pacientes/[id]]', error)
      return NextResponse.json(
        { error: 'Não foi possível atualizar o paciente.' },
        { status: 500 },
      )
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Paciente não encontrado.' },
        { status: 404 },
      )
    }

    return NextResponse.json({ paciente: data as Paciente })
  } catch (error) {
    console.error('[PATCH /api/pacientes/[id]]', error)
    return NextResponse.json(
      { error: 'Não foi possível atualizar o paciente.' },
      { status: 500 },
    )
  }
}

/** DELETE /api/pacientes/[id] — exclui o paciente e seus registros em cascata. */
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { id } = await params
  const idInvalido = validarIdPaciente(id)
  if (idInvalido) return idInvalido

  try {
    const { data, error } = await auth.supabase
      .from('pacientes')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error) {
      console.error('[DELETE /api/pacientes/[id]]', error)
      return NextResponse.json(
        { error: 'Não foi possível excluir o paciente.' },
        { status: 500 },
      )
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Paciente não encontrado.' },
        { status: 404 },
      )
    }

    return NextResponse.json({ success: true, id: data.id })
  } catch (error) {
    console.error('[DELETE /api/pacientes/[id]]', error)
    return NextResponse.json(
      { error: 'Não foi possível excluir o paciente.' },
      { status: 500 },
    )
  }
}
