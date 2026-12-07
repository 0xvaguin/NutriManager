import {
  ClipboardList,
  Sparkles,
  Users,
  UtensilsCrossed,
} from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import type { ResumoDashboard } from '@/lib/pacientes/data'

interface KpiCardsProps {
  resumo: ResumoDashboard
}

/** Indicadores do painel inicial com dados reais do consultório. */
export function KpiCards({ resumo }: KpiCardsProps) {
  const kpis = [
    {
      label: 'Pacientes ativos',
      value: resumo.pacientesAtivos,
      hint: 'Prontuários em acompanhamento',
      icon: Users,
      tone: 'bg-nutri-surface text-nutri-primary',
    },
    {
      label: 'Planos ativos',
      value: resumo.planosAtivos,
      hint: 'Planos alimentares vigentes',
      icon: UtensilsCrossed,
      tone: 'bg-[#dcfce7] text-[#15803d]',
    },
    {
      label: 'Avaliações no mês',
      value: resumo.avaliacoesMes,
      hint: 'Antropometrias registradas',
      icon: ClipboardList,
      tone: 'bg-[#fef3c7] text-[#b45309]',
    },
    {
      label: 'Planos com IA',
      value: resumo.planosComIa,
      hint: 'Cardápios gerados pela Groq',
      icon: Sparkles,
      tone: 'bg-[#ccfbf1] text-nutri-ai',
    },
  ]

  return (
    <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {kpis.map((kpi) => (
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
  )
}
