import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowUpRight,
  Calculator,
  Plus,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { KpiCards } from '@/components/dashboard/KpiCards'
import { RecentPatients } from '@/components/dashboard/RecentPatients'
import { EnvNotice } from '@/components/layout/EnvNotice'
import {
  listarPacientes,
  obterResumoDashboard,
  type PacienteComUltimaAvaliacao,
  type ResumoDashboard,
} from '@/lib/pacientes/data'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Visão geral',
}

const nutriHandle = process.env.NEXT_PUBLIC_NUTRI_HANDLE ?? '@nutri.sabrinasander'

const ATALHOS = [
  {
    href: '/pacientes/novo',
    titulo: 'Cadastrar paciente',
    descricao: 'Dados clínicos, restrições, alergias e primeira avaliação.',
    icon: Plus,
  },
  {
    href: '/planos/novo',
    titulo: 'Montar plano alimentar',
    descricao: 'Refeições, Tabela TACO e metas calculadas em tempo real.',
    icon: UtensilsCrossed,
  },
  {
    href: '/calculadora',
    titulo: 'Calculadora clínica',
    descricao: 'IMC, TMB, GET e macronutrientes com comparação de fórmulas.',
    icon: Calculator,
  },
]

const RESUMO_VAZIO: ResumoDashboard = {
  pacientesAtivos: 0,
  planosAtivos: 0,
  avaliacoesMes: 0,
  planosComIa: 0,
}

export default async function DashboardPage() {
  const supabase = await createClient()

  let resumo = RESUMO_VAZIO
  let recentes: PacienteComUltimaAvaliacao[] = []
  let erro: string | null = null

  if (supabase) {
    try {
      const [resumoData, recentesData] = await Promise.all([
        obterResumoDashboard(supabase),
        listarPacientes(supabase, { limite: 5 }),
      ])
      resumo = resumoData
      recentes = recentesData
    } catch (error) {
      console.error('[dashboard]', error)
      erro =
        'Não foi possível carregar os indicadores do consultório agora. Tente novamente em instantes.'
    }
  }

  return (
    <div className="space-y-6">
      {/* Boas-vindas */}
      <section className="relative overflow-hidden rounded-card border border-nutri-border bg-nutri-primary px-5 py-6 text-white shadow-card sm:px-7 sm:py-7">
        <div
          aria-hidden
          className="absolute -top-20 -right-10 h-64 w-64 rounded-full bg-nutri-secondary/25 blur-3xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-2xl">
            <Badge tone="ai" className="bg-white/12 text-white ring-1 ring-white/15">
              <Sparkles className="h-3 w-3" aria-hidden />
              Painel clínico
            </Badge>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-balance sm:text-3xl">
              Pronta para cuidar de quem confia em você.
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/70">
              Comece cadastrando um paciente ou retome um plano alimentar em
              andamento. Todos os cálculos seguem as diretrizes clínicas
              configuradas.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-2 sm:items-end">
            <Link href="/pacientes/novo">
              <Button className="w-full bg-white text-nutri-primary hover:bg-nutri-surface sm:w-auto">
                <Plus className="h-4 w-4" aria-hidden />
                Novo paciente
              </Button>
            </Link>
            <span className="text-center text-[11px] text-white/60 sm:text-right">
              {nutriHandle}
            </span>
          </div>
        </div>
      </section>

      {!supabase && <EnvNotice />}

      {erro && (
        <div
          role="alert"
          className="rounded-card border border-nutri-error/25 bg-nutri-error/8 px-4 py-3 text-sm text-nutri-error"
        >
          {erro}
        </div>
      )}

      {/* KPIs */}
      <KpiCards resumo={resumo} />

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <RecentPatients pacientes={recentes} />

        {/* Atalhos */}
        <Card>
          <CardHeader>
            <CardTitle>Atalhos rápidos</CardTitle>
            <p className="mt-1 text-sm text-nutri-muted">
              As ferramentas do dia a dia clínico.
            </p>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {ATALHOS.map((atalho) => (
              <Link
                key={atalho.href}
                href={atalho.href}
                className="group flex items-start gap-3 rounded-xl border border-transparent px-3 py-3 transition-colors hover:border-nutri-border hover:bg-nutri-bg"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-nutri-surface text-nutri-primary">
                  <atalho.icon className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-nutri-text">
                      {atalho.titulo}
                    </span>
                    <ArrowUpRight
                      className="h-4 w-4 shrink-0 text-nutri-muted/50 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-nutri-primary"
                      aria-hidden
                    />
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-nutri-muted">
                    {atalho.descricao}
                  </span>
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
