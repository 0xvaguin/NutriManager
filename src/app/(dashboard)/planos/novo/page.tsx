import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { EnvNotice } from '@/components/layout/EnvNotice'
import {
  NovoPlanoForm,
  type PacientePlanoOption,
} from '@/components/planos/NovoPlanoForm'
import { Button } from '@/components/ui/button'
import { calcularNutricao } from '@/lib/nutrition/calculations'
import { listarPacientes } from '@/lib/pacientes/data'
import { createClient } from '@/lib/supabase/server'
import { calculateAge } from '@/lib/utils'
import type { AvaliacaoRow } from '@/types/database'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Novo plano alimentar',
}

interface NovoPlanoPageProps {
  searchParams: Promise<{ paciente?: string; paciente_id?: string }>
}

type AvaliacaoMetas = Pick<
  AvaliacaoRow,
  | 'id'
  | 'meta_calorica_kcal'
  | 'meta_proteina_g'
  | 'meta_carboidrato_g'
  | 'meta_gordura_g'
  | 'meta_fibra_g'
>

export default async function NovoPlanoPage({
  searchParams,
}: NovoPlanoPageProps) {
  const supabase = await createClient()
  if (!supabase) {
    return (
      <div className="space-y-5">
        <EnvNotice />
      </div>
    )
  }

  const params = await searchParams
  const initialPacienteId = (params.paciente ?? params.paciente_id)?.trim() || undefined

  const pacientes = await listarPacientes(supabase, { status: 'ativo' })
  const avaliacaoIds = pacientes
    .map((paciente) => paciente.ultima_avaliacao?.id)
    .filter((id): id is string => Boolean(id))

  const avaliacaoPorId = new Map<string, AvaliacaoMetas>()

  if (avaliacaoIds.length > 0) {
    const { data, error } = await supabase
      .from('avaliacoes')
      .select(
        'id, meta_calorica_kcal, meta_proteina_g, meta_carboidrato_g, meta_gordura_g, meta_fibra_g',
      )
      .in('id', avaliacaoIds)

    if (error) {
      console.error('[planos/novo] avaliacoes', error)
    } else {
      for (const av of (data ?? []) as AvaliacaoMetas[]) {
        avaliacaoPorId.set(av.id, av)
      }
    }
  }

  const opcoesPacientes: PacientePlanoOption[] = pacientes.map((paciente) => {
    const avaliacao = paciente.ultima_avaliacao
      ? avaliacaoPorId.get(paciente.ultima_avaliacao.id)
      : undefined

    if (avaliacao) {
      return {
        id: paciente.id,
        nome: paciente.nome,
        objetivo: paciente.objetivo,
        avaliacao_id: avaliacao.id,
        tem_avaliacao: true,
        meta_calorica_kcal: Math.round(Number(avaliacao.meta_calorica_kcal)),
        meta_proteina_g: Number(avaliacao.meta_proteina_g),
        meta_carboidrato_g: Number(avaliacao.meta_carboidrato_g),
        meta_gordura_g: Number(avaliacao.meta_gordura_g),
        meta_fibra_g: Number(avaliacao.meta_fibra_g),
      }
    }

    const calculoPadrao = calcularNutricao({
      peso_kg: paciente.sexo === 'masculino' ? 78 : 65,
      altura_cm: paciente.sexo === 'masculino' ? 175 : 163,
      idade: Math.max(calculateAge(paciente.data_nascimento), 18),
      sexo: paciente.sexo,
      objetivo: paciente.objetivo,
      nivel_atividade: paciente.nivel_atividade,
    })

    return {
      id: paciente.id,
      nome: paciente.nome,
      objetivo: paciente.objetivo,
      avaliacao_id: null,
      tem_avaliacao: false,
      meta_calorica_kcal: calculoPadrao.meta_calorica_kcal,
      meta_proteina_g: calculoPadrao.meta_proteina_g,
      meta_carboidrato_g: calculoPadrao.meta_carboidrato_g,
      meta_gordura_g: calculoPadrao.meta_gordura_g,
      meta_fibra_g: calculoPadrao.meta_fibra_g,
    }
  })

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            href="/planos"
            className="inline-flex items-center gap-1 text-xs font-semibold text-nutri-muted transition-colors hover:text-nutri-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            Voltar para planos
          </Link>
          <h2 className="mt-2 text-xl font-bold tracking-[-0.02em] text-nutri-text">
            Novo plano alimentar
          </h2>
          <p className="mt-1 text-sm text-nutri-muted">
            Defina o paciente e as metas nutricionais para abrir o montador com
            as refeições iniciais.
          </p>
        </div>

        <Link href="/planos">
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Cancelar
          </Button>
        </Link>
      </div>

      <NovoPlanoForm
        pacientes={opcoesPacientes}
        initialPacienteId={initialPacienteId}
      />
    </div>
  )
}
