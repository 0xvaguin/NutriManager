import type { Metadata } from 'next'
import { Calculator, Sparkles } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { NutritionCalculator } from '@/components/calculadora/NutritionCalculator'
import { TacoQuickConverter } from '@/components/calculadora/TacoQuickConverter'

export const metadata: Metadata = {
  title: 'Calculadora clínica',
  description:
    'Cálculo clínico de IMC, TMB (Mifflin-St Jeor e Harris-Benedict), GET, metas calóricas, macronutrientes, fibras e hidratação.',
}

const RECURSOS = [
  'IMC e classificação OMS',
  'TMB comparada',
  'GET e meta calórica',
  'Macros g/kg ou %',
  'Fibras e hidratação',
]

export default function CalculadoraPage() {
  return (
    <div className="space-y-5">
      <section className="flex flex-col gap-4 rounded-card border border-nutri-border bg-nutri-surface/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-nutri-primary shadow-sm">
            <Calculator className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight text-nutri-text">
              Motor de cálculo nutricional
            </h2>
            <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-nutri-muted">
              Compare Mifflin-St Jeor e Harris-Benedict, ajuste metas por
              objetivo e visualize macronutrientes, fibras e hidratação em tempo
              real.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {RECURSOS.map((recurso) => (
            <Badge key={recurso} tone="primary">
              <Sparkles className="h-3 w-3" aria-hidden />
              {recurso}
            </Badge>
          ))}
        </div>
      </section>

      <NutritionCalculator />

      <TacoQuickConverter />
    </div>
  )
}
