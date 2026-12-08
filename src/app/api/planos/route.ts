import { NextResponse, type NextRequest } from 'next/server'
import { obterPaciente } from '@/lib/pacientes/data'
import {
  listarPlanos,
  REFEICOES_PADRAO_INICIAIS,
  substituirRefeicoesEItens,
  type RefeicaoComItens,
} from '@/lib/planos/data'
import { criarPlanoSchema, filtroPlanosSchema } from '@/lib/planos/schemas'
import { detalhesZod, requireApiUser } from '@/lib/supabase/api'
import { todayISO } from '@/lib/utils'
import type { PlanoAlimentarInsert, PlanoAlimentarRow } from '@/types/database'

export const dynamic = 'force-dynamic'

/**
 * GET /api/planos?status=&paciente_id=&q=
 *
 * Lista os planos alimentares da nutricionista autenticada.
 */
export async function GET(request: NextRequest) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { searchParams } = request.nextUrl
  const parsed = filtroPlanosSchema.safeParse({
    status: searchParams.get('status') || undefined,
    paciente_id: searchParams.get('paciente_id') || undefined,
    q: searchParams.get('q') || undefined,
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
    const planos = await listarPlanos(auth.supabase, {
      status: parsed.data.status,
      pacienteId: parsed.data.paciente_id,
      q: parsed.data.q,
    })

    return NextResponse.json({ planos, total: planos.length })
  } catch (error) {
    console.error('[GET /api/planos]', error)
    return NextResponse.json(
      { error: 'Não foi possível listar os planos.' },
      { status: 500 },
    )
  }
}

/**
 * POST /api/planos
 *
 * Cria um novo plano alimentar, opcionalmente com refeições informadas
 * ou com o conjunto padrão de 5 refeições iniciais.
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

  const parsed = criarPlanoSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados do plano inválidos.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  const dados = parsed.data

  try {
    const paciente = await obterPaciente(auth.supabase, dados.paciente_id)
    if (!paciente) {
      return NextResponse.json(
        { error: 'Paciente não encontrado.' },
        { status: 404 },
      )
    }

    const novoPlano: PlanoAlimentarInsert = {
      paciente_id: dados.paciente_id,
      avaliacao_id: dados.avaliacao_id ?? null,
      titulo: dados.titulo,
      descricao: dados.descricao ?? null,
      status: dados.status,
      data_inicio: dados.data_inicio ?? todayISO(),
      data_fim: dados.data_fim ?? null,
      meta_calorica_kcal: dados.meta_calorica_kcal,
      meta_proteina_g: dados.meta_proteina_g,
      meta_carboidrato_g: dados.meta_carboidrato_g,
      meta_gordura_g: dados.meta_gordura_g,
      meta_fibra_g: dados.meta_fibra_g,
      orientacoes_gerais: dados.orientacoes_gerais ?? null,
      gerado_por_ia: dados.gerado_por_ia,
    }

    const { data: planoData, error: erroPlano } = await auth.supabase
      .from('planos_alimentares')
      .insert(novoPlano)
      .select('*')
      .single()

    if (erroPlano || !planoData) {
      console.error('[POST /api/planos] plano', erroPlano)
      return NextResponse.json(
        { error: 'Não foi possível criar o plano.' },
        { status: 500 },
      )
    }

    const planoInserido = planoData as PlanoAlimentarRow
    let refeicoes: RefeicaoComItens[] = []

    const refeicoesIniciais =
      dados.refeicoes !== undefined
        ? dados.refeicoes
        : dados.criar_refeicoes_padrao
          ? REFEICOES_PADRAO_INICIAIS
          : null

    if (refeicoesIniciais !== null) {
      try {
        const resultado = await substituirRefeicoesEItens(
          auth.supabase,
          planoInserido.id,
          refeicoesIniciais,
        )
        refeicoes = resultado.refeicoes
      } catch (erroRefeicoes) {
        console.error('[POST /api/planos] refeicoes', erroRefeicoes)
        await auth.supabase
          .from('planos_alimentares')
          .delete()
          .eq('id', planoInserido.id)

        return NextResponse.json(
          { error: 'Não foi possível salvar as refeições do plano.' },
          { status: 500 },
        )
      }
    }

    const { data: planoAtualizado, error: erroBusca } = await auth.supabase
      .from('planos_alimentares')
      .select('*')
      .eq('id', planoInserido.id)
      .single()

    if (erroBusca || !planoAtualizado) {
      return NextResponse.json(
        { plano: planoInserido, refeicoes },
        { status: 201 },
      )
    }

    return NextResponse.json(
      { plano: planoAtualizado as PlanoAlimentarRow, refeicoes },
      { status: 201 },
    )
  } catch (error) {
    console.error('[POST /api/planos]', error)
    return NextResponse.json(
      { error: 'Não foi possível criar o plano.' },
      { status: 500 },
    )
  }
}
