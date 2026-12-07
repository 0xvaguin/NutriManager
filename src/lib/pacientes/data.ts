import type { SupabaseClient } from '@supabase/supabase-js'
import type {
  Avaliacao,
  Database,
  Paciente,
  PlanoAlimentar,
} from '@/types/database'

/** Resumo da última avaliação exibido em listas e no dashboard. */
export interface UltimaAvaliacaoResumo {
  id: string
  data_avaliacao: string
  peso_kg: number
  imc: number
  classificacao_imc: string
  meta_calorica_kcal: number
}

export type PacienteComUltimaAvaliacao = Paciente & {
  ultima_avaliacao: UltimaAvaliacaoResumo | null
}

export interface FiltroPacientes {
  busca?: string
  status?: 'ativo' | 'inativo'
  limite?: number
}

export interface ResumoDashboard {
  pacientesAtivos: number
  planosAtivos: number
  avaliacoesMes: number
  planosComIa: number
}

const LIMITE_PADRAO = 500

function sanitizarBusca(busca: string): string {
  return busca
    .replace(/[%_,()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function inicioDoMesISO(): string {
  const agora = new Date()
  const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1)
  const offset = inicio.getTimezoneOffset() * 60_000
  return new Date(inicio.getTime() - offset).toISOString().slice(0, 10)
}

function resumirAvaliacao(avaliacao: Avaliacao): UltimaAvaliacaoResumo {
  return {
    id: avaliacao.id,
    data_avaliacao: avaliacao.data_avaliacao,
    peso_kg: Number(avaliacao.peso_kg),
    imc: Number(avaliacao.imc),
    classificacao_imc: avaliacao.classificacao_imc,
    meta_calorica_kcal: Number(avaliacao.meta_calorica_kcal),
  }
}

/**
 * Lista os pacientes da nutricionista autenticada (RLS), com busca por nome,
 * e-mail ou telefone, filtro de status e a última avaliação de cada um.
 */
export async function listarPacientes(
  supabase: SupabaseClient<Database>,
  filtro: FiltroPacientes = {},
): Promise<PacienteComUltimaAvaliacao[]> {
  const limite = filtro.limite ?? LIMITE_PADRAO

  let query = supabase
    .from('pacientes')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limite)

  if (filtro.status) {
    query = query.eq('status', filtro.status)
  }

  const termo = filtro.busca ? sanitizarBusca(filtro.busca) : ''
  if (termo) {
    query = query.or(
      `nome.ilike.%${termo}%,email.ilike.%${termo}%,telefone.ilike.%${termo}%`,
    )
  }

  const { data, error } = await query
  if (error) throw error

  const pacientes = (data ?? []) as Paciente[]
  if (pacientes.length === 0) return []

  const { data: avaliacoesData, error: erroAvaliacoes } = await supabase
    .from('avaliacoes')
    .select('*')
    .in(
      'paciente_id',
      pacientes.map((paciente) => paciente.id),
    )
    .order('data_avaliacao', { ascending: false })
    .order('created_at', { ascending: false })

  if (erroAvaliacoes) throw erroAvaliacoes

  const ultimaPorPaciente = new Map<string, Avaliacao>()
  for (const avaliacao of (avaliacoesData ?? []) as Avaliacao[]) {
    if (!ultimaPorPaciente.has(avaliacao.paciente_id)) {
      ultimaPorPaciente.set(avaliacao.paciente_id, avaliacao)
    }
  }

  return pacientes.map((paciente) => {
    const avaliacao = ultimaPorPaciente.get(paciente.id)

    return {
      ...paciente,
      ultima_avaliacao: avaliacao ? resumirAvaliacao(avaliacao) : null,
    }
  })
}

/** Obtém um paciente pelo id respeitando o RLS da nutricionista. */
export async function obterPaciente(
  supabase: SupabaseClient<Database>,
  id: string,
): Promise<Paciente | null> {
  const { data, error } = await supabase
    .from('pacientes')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (error) throw error
  return (data as Paciente | null) ?? null
}

/** Histórico completo de avaliações, da mais recente para a mais antiga. */
export async function listarAvaliacoes(
  supabase: SupabaseClient<Database>,
  pacienteId: string,
): Promise<Avaliacao[]> {
  const { data, error } = await supabase
    .from('avaliacoes')
    .select('*')
    .eq('paciente_id', pacienteId)
    .order('data_avaliacao', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as Avaliacao[]
}

/** Planos alimentares do paciente, do mais recente para o mais antigo. */
export async function listarPlanosPaciente(
  supabase: SupabaseClient<Database>,
  pacienteId: string,
): Promise<PlanoAlimentar[]> {
  const { data, error } = await supabase
    .from('planos_alimentares')
    .select('*')
    .eq('paciente_id', pacienteId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as PlanoAlimentar[]
}

/** Indicadores do painel inicial. */
export async function obterResumoDashboard(
  supabase: SupabaseClient<Database>,
): Promise<ResumoDashboard> {
  const [pacientesAtivos, planosAtivos, avaliacoesMes, planosComIa] =
    await Promise.all([
      supabase
        .from('pacientes')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'ativo'),
      supabase
        .from('planos_alimentares')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'ativo'),
      supabase
        .from('avaliacoes')
        .select('*', { count: 'exact', head: true })
        .gte('data_avaliacao', inicioDoMesISO()),
      supabase
        .from('planos_alimentares')
        .select('*', { count: 'exact', head: true })
        .eq('gerado_por_ia', true),
    ])

  return {
    pacientesAtivos: pacientesAtivos.count ?? 0,
    planosAtivos: planosAtivos.count ?? 0,
    avaliacoesMes: avaliacoesMes.count ?? 0,
    planosComIa: planosComIa.count ?? 0,
  }
}
