import type { SupabaseClient } from '@supabase/supabase-js'
import {
  calcularTotaisItens,
  type ValoresNutricionais,
} from '@/lib/nutrition/calculations'
import { obterPaciente } from '@/lib/pacientes/data'
import type { RefeicaoInput } from '@/lib/planos/schemas'
import type {
  Database,
  PacienteRow,
  PlanoAlimentarRow,
  RefeicaoInsert,
  RefeicaoItemInsert,
  RefeicaoItemRow,
  RefeicaoRow,
} from '@/types/database'
import type { StatusPlano } from '@/types/nutrition'

export interface RefeicaoComItens extends RefeicaoRow {
  itens: RefeicaoItemRow[]
}

export interface PlanoComPaciente extends PlanoAlimentarRow {
  paciente_nome: string
  paciente_objetivo: PacienteRow['objetivo']
}

export interface PlanoCompleto {
  plano: PlanoAlimentarRow
  paciente: PacienteRow
  refeicoes: RefeicaoComItens[]
}

export interface FiltroPlanos {
  status?: StatusPlano
  pacienteId?: string
  q?: string
}

export const REFEICOES_PADRAO_INICIAIS: RefeicaoInput[] = [
  { nome: 'Café da manhã', horario: '07:30', ordem: 0, itens: [] },
  { nome: 'Lanche da manhã', horario: '10:00', ordem: 1, itens: [] },
  { nome: 'Almoço', horario: '12:30', ordem: 2, itens: [] },
  { nome: 'Lanche da tarde', horario: '16:00', ordem: 3, itens: [] },
  { nome: 'Jantar', horario: '19:30', ordem: 4, itens: [] },
]

function sanitizarBusca(busca: string): string {
  return busca
    .replace(/[%_,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Lista os planos alimentares da nutricionista autenticada (RLS), ordenados
 * por atualização mais recente e enriquecidos com nome e objetivo do paciente.
 */
export async function listarPlanos(
  supabase: SupabaseClient<Database>,
  filtros: FiltroPlanos = {},
): Promise<PlanoComPaciente[]> {
  let query = supabase
    .from('planos_alimentares')
    .select('*')
    .order('updated_at', { ascending: false })

  if (filtros.status) {
    query = query.eq('status', filtros.status)
  }

  if (filtros.pacienteId) {
    query = query.eq('paciente_id', filtros.pacienteId)
  }

  const termo = filtros.q ? sanitizarBusca(filtros.q) : ''
  if (termo) {
    query = query.ilike('titulo', `%${termo}%`)
  }

  const { data: planosData, error: erroPlanos } = await query
  if (erroPlanos) throw erroPlanos

  const planos = (planosData ?? []) as PlanoAlimentarRow[]
  if (planos.length === 0) return []

  const pacienteIds = Array.from(new Set(planos.map((p) => p.paciente_id)))
  const { data: pacientesData, error: erroPacientes } = await supabase
    .from('pacientes')
    .select('id, nome, objetivo')
    .in('id', pacienteIds)

  if (erroPacientes) throw erroPacientes

  const pacientePorId = new Map<
    string,
    Pick<PacienteRow, 'id' | 'nome' | 'objetivo'>
  >()
  for (const paciente of (pacientesData ?? []) as Array<
    Pick<PacienteRow, 'id' | 'nome' | 'objetivo'>
  >) {
    pacientePorId.set(paciente.id, paciente)
  }

  return planos.map((plano) => {
    const paciente = pacientePorId.get(plano.paciente_id)
    return {
      ...plano,
      paciente_nome: paciente?.nome ?? 'Paciente',
      paciente_objetivo: paciente?.objetivo ?? 'reeducacao_alimentar',
    }
  })
}

/**
 * Obtém o plano alimentar completo com paciente, refeições e itens ordenados.
 * Retorna `null` se o plano ou o paciente não existir.
 */
export async function obterPlanoCompleto(
  supabase: SupabaseClient<Database>,
  planoId: string,
): Promise<PlanoCompleto | null> {
  const { data: planoData, error: erroPlano } = await supabase
    .from('planos_alimentares')
    .select('*')
    .eq('id', planoId)
    .maybeSingle()

  if (erroPlano) throw erroPlano
  if (!planoData) return null

  const plano = planoData as PlanoAlimentarRow
  const paciente = await obterPaciente(supabase, plano.paciente_id)
  if (!paciente) return null

  const { data: refeicoesData, error: erroRefeicoes } = await supabase
    .from('refeicoes')
    .select('*')
    .eq('plano_id', planoId)
    .order('ordem', { ascending: true })
    .order('created_at', { ascending: true })

  if (erroRefeicoes) throw erroRefeicoes

  const refeicoes = (refeicoesData ?? []) as RefeicaoRow[]
  if (refeicoes.length === 0) {
    return { plano, paciente, refeicoes: [] }
  }

  const { data: itensData, error: erroItens } = await supabase
    .from('refeicao_itens')
    .select('*')
    .in(
      'refeicao_id',
      refeicoes.map((r) => r.id),
    )
    .order('ordem', { ascending: true })
    .order('created_at', { ascending: true })

  if (erroItens) throw erroItens

  const itensPorRefeicao = new Map<string, RefeicaoItemRow[]>()
  for (const item of (itensData ?? []) as RefeicaoItemRow[]) {
    const lista = itensPorRefeicao.get(item.refeicao_id)
    if (lista) {
      lista.push(item)
    } else {
      itensPorRefeicao.set(item.refeicao_id, [item])
    }
  }

  return {
    plano,
    paciente,
    refeicoes: refeicoes.map((refeicao) => ({
      ...refeicao,
      itens: itensPorRefeicao.get(refeicao.id) ?? [],
    })),
  }
}

/**
 * Substitui integralmente as refeições e itens de um plano alimentar e
 * recalcula os totais nutricionais gravados em `planos_alimentares`.
 */
export async function substituirRefeicoesEItens(
  supabase: SupabaseClient<Database>,
  planoId: string,
  refeicoes: RefeicaoInput[],
): Promise<{ refeicoes: RefeicaoComItens[]; totais: ValoresNutricionais }> {
  const { error: erroDelete } = await supabase
    .from('refeicoes')
    .delete()
    .eq('plano_id', planoId)

  if (erroDelete) throw erroDelete

  let refeicoesComItens: RefeicaoComItens[] = []
  const todosItensInput: RefeicaoItemInsert[] = []

  if (refeicoes.length > 0) {
    const refeicoesParaInserir: RefeicaoInsert[] = refeicoes.map(
      (refeicao, index) => ({
        plano_id: planoId,
        nome: refeicao.nome,
        horario: refeicao.horario ?? '08:00',
        ordem: refeicao.ordem ?? index,
        observacoes: refeicao.observacoes ?? null,
      }),
    )

    const { data: refeicoesInseridas, error: erroInsertRefeicoes } =
      await supabase
        .from('refeicoes')
        .insert(refeicoesParaInserir)
        .select('*')

    if (erroInsertRefeicoes) throw erroInsertRefeicoes

    const refeicoesRows = (refeicoesInseridas ?? []) as RefeicaoRow[]

    refeicoesRows.forEach((refeicaoRow, index) => {
      const itensOrigem = refeicoes[index]?.itens ?? []
      itensOrigem.forEach((item, itemIndex) => {
        todosItensInput.push({
          refeicao_id: refeicaoRow.id,
          taco_id: item.taco_id ?? null,
          alimento_nome: item.alimento_nome,
          categoria_taco: item.categoria_taco ?? null,
          quantidade_g: item.quantidade_g,
          medida_caseira: item.medida_caseira ?? null,
          calorias_kcal: item.calorias_kcal,
          proteina_g: item.proteina_g,
          carboidrato_g: item.carboidrato_g,
          gordura_g: item.gordura_g,
          fibra_g: item.fibra_g ?? 0,
          substituicoes: item.substituicoes ?? [],
          ordem: item.ordem ?? itemIndex,
        })
      })
    })

    const itensPorRefeicao = new Map<string, RefeicaoItemRow[]>()

    if (todosItensInput.length > 0) {
      const { data: itensInseridos, error: erroInsertItens } = await supabase
        .from('refeicao_itens')
        .insert(todosItensInput)
        .select('*')

      if (erroInsertItens) throw erroInsertItens

      for (const item of (itensInseridos ?? []) as RefeicaoItemRow[]) {
        const lista = itensPorRefeicao.get(item.refeicao_id)
        if (lista) {
          lista.push(item)
        } else {
          itensPorRefeicao.set(item.refeicao_id, [item])
        }
      }
    }

    refeicoesComItens = refeicoesRows
      .map((refeicaoRow) => ({
        ...refeicaoRow,
        itens: (itensPorRefeicao.get(refeicaoRow.id) ?? []).sort(
          (a, b) => a.ordem - b.ordem,
        ),
      }))
      .sort((a, b) => a.ordem - b.ordem)
  }

  const totais = calcularTotaisItens(todosItensInput)

  const { error: erroUpdateTotais } = await supabase
    .from('planos_alimentares')
    .update({
      total_calorias_kcal: totais.calorias_kcal,
      total_proteina_g: totais.proteina_g,
      total_carboidrato_g: totais.carboidrato_g,
      total_gordura_g: totais.gordura_g,
      total_fibra_g: totais.fibra_g,
    })
    .eq('id', planoId)

  if (erroUpdateTotais) throw erroUpdateTotais

  return { refeicoes: refeicoesComItens, totais }
}
