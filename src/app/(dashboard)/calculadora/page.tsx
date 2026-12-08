import type { Metadata } from 'next'
import { Calculator } from 'lucide-react'
import { NutritionCalculator } from '@/components/calculadora/NutritionCalculator'
import { TacoQuickConverter } from '@/components/calculadora/TacoQuickConverter'

export const metadata: Metadata = {
  title: 'Calculadora clínica',
  description:
    'Cálculo clínico de IMC, TMB (Mifflin-St Jeor e Harris-Benedict), GET, metas calóricas, macronutrientes, fibras e hidratação.',
}

export default function CalculadoraPage() {
  return (
    <div className="space-y-5">
      <section className="flex items-start gap-3.5 rounded-card border border-nutri-border bg-nutri-surface/70 px-5 py-4 sm:items-center sm:px-6">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-nutri-border bg-nutri-card text-nutri-primary shadow-xs">
          <Calculator className="h-5 w-5" strokeWidth={1.75} aria-hidden />
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold tracking-[-0.02em] text-nutri-text">
            Motor de cálculo nutricional
          </h2>
          <p className="mt-0.5 max-w-2xl text-sm leading-relaxed text-nutri-muted">
            IMC OMS, comparação entre Mifflin-St Jeor e Harris-Benedict, GET,
            metas em g/kg ou percentual, fibras e hidratação em tempo real.
          </p>
        </div>
      </section>

      <NutritionCalculator />

      <TacoQuickConverter />
    </div>
  )
}
