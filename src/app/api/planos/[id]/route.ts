import { NextResponse, type NextRequest } from 'next/server'
import { idUuidSchema } from '@/lib/pacientes/schemas'
import {
  obterPlanoCompleto,
  substituirRefeicoesEItens,
} from '@/lib/planos/data'
import { atualizarPlanoSchema } from '@/lib/planos/schemas'
import { detalhesZod, requireApiUser } from '@/lib/supabase/api'
import type { PlanoAlimentarUpdate } from '@/types/database'

export const dynamic = 'force-dynamic'

interface RouteContext {
  params: Promise<{ id: string }>
}

function validarIdPlano(id: string): NextResponse | null {
  const parsed = idUuidSchema.safeParse(id)
  if (parsed.success) return null

  return NextResponse.json(
    {
      error: 'Identificador de plano inválido.',
      detalhes: detalhesZod(parsed.error),
    },
    { status: 400 },
  )
}

/**
 * GET /api/planos/[id]
 *
 * Retorna o plano alimentar completo com paciente, refeições e itens.
 */
export async function GET(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { id } = await params
  const idInvalido = validarIdPlano(id)
  if (idInvalido) return idInvalido

  try {
    const completo = await obterPlanoCompleto(auth.supabase, id)
    if (!completo) {
      return NextResponse.json(
        { error: 'Plano alimentar não encontrado.' },
        { status: 404 },
      )
    }

    return NextResponse.json(completo)
  } catch (error) {
    console.error('[GET /api/planos/[id]]', error)
    return NextResponse.json(
      { error: 'Não foi possível obter o plano alimentar.' },
      { status: 500 },
    )
  }
}

/**
 * PATCH /api/planos/[id]
 *
 * Atualiza os dados do plano e/ou substitui suas refeições e itens.
 */
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { id } = await params
  const idInvalido = validarIdPlano(id)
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

  const parsed = atualizarPlanoSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados do plano inválidos.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  try {
    const { data: existente, error: erroBusca } = await auth.supabase
      .from('planos_alimentares')
      .select('id')
      .eq('id', id)
      .maybeSingle()

    if (erroBusca) {
      console.error('[PATCH /api/planos/[id]] busca', erroBusca)
      return NextResponse.json(
        { error: 'Não foi possível atualizar o plano.' },
        { status: 500 },
      )
    }

    if (!existente) {
      return NextResponse.json(
        { error: 'Plano alimentar não encontrado.' },
        { status: 404 },
      )
    }

    const { refeicoes, ...campos } = parsed.data
    const atualizacao: PlanoAlimentarUpdate = {}

    if (campos.titulo !== undefined) atualizacao.titulo = campos.titulo
    if (campos.descricao !== undefined) atualizacao.descricao = campos.descricao
    if (campos.status !== undefined) atualizacao.status = campos.status
    if (campos.data_inicio !== undefined)
      atualizacao.data_inicio = campos.data_inicio
    if (campos.data_fim !== undefined) atualizacao.data_fim = campos.data_fim
    if (campos.meta_calorica_kcal !== undefined)
      atualizacao.meta_calorica_kcal = campos.meta_calorica_kcal
    if (campos.meta_proteina_g !== undefined)
      atualizacao.meta_proteina_g = campos.meta_proteina_g
    if (campos.meta_carboidrato_g !== undefined)
      atualizacao.meta_carboidrato_g = campos.meta_carboidrato_g
    if (campos.meta_gordura_g !== undefined)
      atualizacao.meta_gordura_g = campos.meta_gordura_g
    if (campos.meta_fibra_g !== undefined)
      atualizacao.meta_fibra_g = campos.meta_fibra_g
    if (campos.orientacoes_gerais !== undefined)
      atualizacao.orientacoes_gerais = campos.orientacoes_gerais
    if (campos.gerado_por_ia !== undefined)
      atualizacao.gerado_por_ia = campos.gerado_por_ia

    if (Object.keys(atualizacao).length > 0) {
      const { error: erroUpdate } = await auth.supabase
        .from('planos_alimentares')
        .update(atualizacao)
        .eq('id', id)

      if (erroUpdate) {
        console.error('[PATCH /api/planos/[id]] update', erroUpdate)
        return NextResponse.json(
          { error: 'Não foi possível atualizar o plano.' },
          { status: 500 },
        )
      }
    }

    if (refeicoes !== undefined) {
      await substituirRefeicoesEItens(auth.supabase, id, refeicoes)
    }

    const atualizado = await obterPlanoCompleto(auth.supabase, id)
    if (!atualizado) {
      return NextResponse.json(
        { error: 'Plano alimentar não encontrado.' },
        { status: 404 },
      )
    }

    return NextResponse.json(atualizado)
  } catch (error) {
    console.error('[PATCH /api/planos/[id]]', error)
    return NextResponse.json(
      { error: 'Não foi possível atualizar o plano.' },
      { status: 500 },
    )
  }
}

/**
 * DELETE /api/planos/[id]
 *
 * Exclui o plano alimentar (refeições e itens caem via ON DELETE CASCADE).
 */
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { id } = await params
  const idInvalido = validarIdPlano(id)
  if (idInvalido) return idInvalido

  try {
    const { data, error } = await auth.supabase
      .from('planos_alimentares')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle()

    if (error) {
      console.error('[DELETE /api/planos/[id]]', error)
      return NextResponse.json(
        { error: 'Não foi possível excluir o plano.' },
        { status: 500 },
      )
    }

    if (!data) {
      return NextResponse.json(
        { error: 'Plano alimentar não encontrado.' },
        { status: 404 },
      )
    }

    return NextResponse.json({ success: true, id: data.id })
  } catch (error) {
    console.error('[DELETE /api/planos/[id]]', error)
    return NextResponse.json(
      { error: 'Não foi possível excluir o plano.' },
      { status: 500 },
    )
  }
}
