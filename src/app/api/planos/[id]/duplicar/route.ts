import { NextResponse, type NextRequest } from 'next/server'
import { z } from 'zod'
import { obterPaciente } from '@/lib/pacientes/data'
import { idUuidSchema } from '@/lib/pacientes/schemas'
import {
  obterPlanoCompleto,
  substituirRefeicoesEItens,
} from '@/lib/planos/data'
import type { RefeicaoInput } from '@/lib/planos/schemas'
import { detalhesZod, requireApiUser } from '@/lib/supabase/api'
import { todayISO } from '@/lib/utils'
import type { PlanoAlimentarInsert, PlanoAlimentarRow } from '@/types/database'

export const dynamic = 'force-dynamic'

interface RouteContext {
  params: Promise<{ id: string }>
}

const duplicarPlanoBodySchema = z.object({
  paciente_id: idUuidSchema.optional(),
  titulo: z.string().trim().min(2, 'O título deve ter pelo menos 2 caracteres.').max(160).optional(),
})

function normalizeHorario(horario: string | null | undefined): string {
  const trimmed = (horario ?? '').trim()
  if (/^\d{2}:\d{2}$/.test(trimmed)) return trimmed
  const match = trimmed.match(/^(\d{1,2}):(\d{2})/)
  if (!match) return '08:00'
  return `${match[1].padStart(2, '0')}:${match[2]}`
}

function buildCopyTitle(originalTitle: string): string {
  const clean = originalTitle.trim()
  if (/\(cópia\)$/i.test(clean)) return clean.slice(0, 160)
  const suffix = ' (cópia)'
  return `${clean.slice(0, 160 - suffix.length)}${suffix}`
}

/**
 * POST /api/planos/[id]/duplicar
 *
 * Duplica um plano alimentar completo (metas, orientações, refeições,
 * itens TACO e substituições) como novo rascunho para o mesmo paciente
 * ou para outro paciente selecionado.
 */
export async function POST(request: NextRequest, { params }: RouteContext) {
  const auth = await requireApiUser()
  if (!auth.ok) return auth.response

  const { id } = await params
  const idParsed = idUuidSchema.safeParse(id)
  if (!idParsed.success) {
    return NextResponse.json(
      {
        error: 'Identificador de plano inválido.',
        detalhes: detalhesZod(idParsed.error),
      },
      { status: 400 },
    )
  }

  let body: unknown = {}
  const rawText = await request.text()
  if (rawText.trim()) {
    try {
      body = JSON.parse(rawText)
    } catch {
      return NextResponse.json(
        { error: 'Corpo da requisição inválido: envie um JSON válido.' },
        { status: 400 },
      )
    }
  }

  const parsed = duplicarPlanoBodySchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Dados inválidos para duplicar o plano.',
        detalhes: detalhesZod(parsed.error),
      },
      { status: 400 },
    )
  }

  try {
    const origem = await obterPlanoCompleto(auth.supabase, id)
    if (!origem) {
      return NextResponse.json(
        { error: 'Plano alimentar não encontrado.' },
        { status: 404 },
      )
    }

    const destinoPacienteId = parsed.data.paciente_id ?? origem.plano.paciente_id
    const mesmoPaciente = destinoPacienteId === origem.plano.paciente_id

    if (!mesmoPaciente) {
      const pacienteDestino = await obterPaciente(auth.supabase, destinoPacienteId)
      if (!pacienteDestino) {
        return NextResponse.json(
          { error: 'Paciente de destino não encontrado.' },
          { status: 404 },
        )
      }
    }

    const novoPlanoInsert: PlanoAlimentarInsert = {
      paciente_id: destinoPacienteId,
      avaliacao_id: mesmoPaciente ? origem.plano.avaliacao_id : null,
      titulo: parsed.data.titulo ?? buildCopyTitle(origem.plano.titulo),
      descricao: origem.plano.descricao,
      status: 'rascunho',
      data_inicio: todayISO(),
      data_fim: null,
      meta_calorica_kcal: Math.round(Number(origem.plano.meta_calorica_kcal)),
      meta_proteina_g: Number(origem.plano.meta_proteina_g),
      meta_carboidrato_g: Number(origem.plano.meta_carboidrato_g),
      meta_gordura_g: Number(origem.plano.meta_gordura_g),
      meta_fibra_g: Number(origem.plano.meta_fibra_g),
      orientacoes_gerais: origem.plano.orientacoes_gerais,
      gerado_por_ia: origem.plano.gerado_por_ia,
    }

    const { data: planoCriado, error: erroInsert } = await auth.supabase
      .from('planos_alimentares')
      .insert(novoPlanoInsert)
      .select('*')
      .single()

    if (erroInsert || !planoCriado) {
      console.error('[POST /api/planos/[id]/duplicar] plano', erroInsert)
      return NextResponse.json(
        { error: 'Não foi possível duplicar o plano alimentar.' },
        { status: 500 },
      )
    }

    const planoInserido = planoCriado as PlanoAlimentarRow

    const refeicoesCopia: RefeicaoInput[] = origem.refeicoes.map((refeicao, index) => ({
      nome: refeicao.nome,
      horario: normalizeHorario(refeicao.horario),
      ordem: refeicao.ordem ?? index,
      observacoes: refeicao.observacoes ?? null,
      itens: refeicao.itens.map((item, itemIdx) => ({
        taco_id: item.taco_id ?? null,
        alimento_nome: item.alimento_nome,
        categoria_taco: item.categoria_taco ?? null,
        quantidade_g: Number(item.quantidade_g),
        medida_caseira: item.medida_caseira ?? null,
        calorias_kcal: Number(item.calorias_kcal),
        proteina_g: Number(item.proteina_g),
        carboidrato_g: Number(item.carboidrato_g),
        gordura_g: Number(item.gordura_g),
        fibra_g: Number(item.fibra_g ?? 0),
        substituicoes: Array.isArray(item.substituicoes) ? item.substituicoes : [],
        ordem: item.ordem ?? itemIdx,
      })),
    }))

    try {
      const { refeicoes } = await substituirRefeicoesEItens(
        auth.supabase,
        planoInserido.id,
        refeicoesCopia,
      )

      const { data: planoAtualizado } = await auth.supabase
        .from('planos_alimentares')
        .select('*')
        .eq('id', planoInserido.id)
        .single()

      return NextResponse.json(
        {
          plano: (planoAtualizado as PlanoAlimentarRow | null) ?? planoInserido,
          refeicoes,
        },
        { status: 201 },
      )
    } catch (erroRefeicoes) {
      console.error('[POST /api/planos/[id]/duplicar] refeicoes', erroRefeicoes)
      await auth.supabase
        .from('planos_alimentares')
        .delete()
        .eq('id', planoInserido.id)

      return NextResponse.json(
        { error: 'Não foi possível copiar as refeições do plano.' },
        { status: 500 },
      )
    }
  } catch (error) {
    console.error('[POST /api/planos/[id]/duplicar]', error)
    return NextResponse.json(
      { error: 'Não foi possível duplicar o plano alimentar.' },
      { status: 500 },
    )
  }
}
