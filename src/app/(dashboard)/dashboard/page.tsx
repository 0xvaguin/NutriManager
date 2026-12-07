import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowUpRight,
  Calculator,
  ClipboardList,
  Plus,
  Sparkles,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const metadata: Metadata = {
  title: 'Visão geral',
}

const nutriHandle = process.env.NEXT_PUBLIC_NUTRI_HANDLE ?? '@nutri.sabrinasander'

const KPIS = [
  {
    label: 'Pacientes ativos',
    value: '0',
    hint: 'Prontuários em acompanhamento',
    icon: Users,
    tone: 'bg-nutri-surface text-nutri-primary',
  },
  {
    label: 'Planos ativos',
    value: '0',
    hint: 'Planos alimentares vigentes',
    icon: UtensilsCrossed,
    tone: 'bg-[#dcfce7] text-[#15803d]',
  },
  {
    label: 'Avaliações no mês',
    value: '0',
    hint: 'Antropometrias registradas',
    icon: ClipboardList,
    tone: 'bg-[#fef3c7] text-[#b45309]',
  },
  {
    label: 'Sugestões com IA',
    value: '0',
    hint: 'Cardápios gerados pela Groq',
    icon: Sparkles,
    tone: 'bg-[#ccfbf1] text-nutri-ai',
  },
]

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

export default function DashboardPage() {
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

      {/* KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {KPIS.map((kpi) => (
          <Card key={kpi.label}>
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div className="min-w-0">
                <p className="nutri-label">{kpi.label}</p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-nutri-text">
                  {kpi.value}
                </p>
                <p className="mt-1 truncate text-xs text-nutri-muted">{kpi.hint}</p>
              </div>
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${kpi.tone}`}
              >
                <kpi.icon className="h-5 w-5" aria-hidden />
              </span>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        {/* Pacientes recentes */}
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Atendimentos recentes</CardTitle>
              <p className="mt-1 text-sm text-nutri-muted">
                Seus últimos pacientes aparecerão aqui.
              </p>
            </div>
            <Link
              href="/pacientes"
              className="inline-flex items-center gap-1 text-xs font-semibold text-nutri-primary hover:text-nutri-primary-hover"
            >
              Ver todos
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-nutri-border bg-nutri-bg/60 px-6 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-nutri-surface text-nutri-primary">
                <Users className="h-6 w-6" aria-hidden />
              </span>
              <p className="mt-4 text-sm font-semibold text-nutri-text">
                Nenhum paciente cadastrado ainda
              </p>
              <p className="mt-1 max-w-sm text-xs leading-relaxed text-nutri-muted">
                Cadastre o primeiro paciente para acompanhar avaliações
                antropométricas e evolução clínica.
              </p>
              <Link href="/pacientes/novo" className="mt-4">
                <Button size="sm">
                  <Plus className="h-4 w-4" aria-hidden />
                  Cadastrar paciente
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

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
