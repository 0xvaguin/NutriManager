'use client'

import { calcularAderencia, type ValoresNutricionais } from '@/lib/nutrition/calculations'
import { cn, formatInteger, formatNumber } from '@/lib/utils'
import type { AderenciaStatus } from '@/types/nutrition'

export interface MacroMetas {
  meta_calorica_kcal: number
  meta_proteina_g: number
  meta_carboidrato_g: number
  meta_gordura_g: number
  meta_fibra_g: number
}

interface MacroSummaryBarProps {
  totais: ValoresNutricionais
  metas: MacroMetas
}

const STATUS_STYLES: Record<
  AderenciaStatus,
  { bar: string; badge: string; label: string }
> = {
  ideal: {
    bar: 'bg-nutri-success',
    badge: 'bg-nutri-success/15 text-[#15803d]',
    label: 'Na meta',
  },
  atencao: {
    bar: 'bg-nutri-alert',
    badge: 'bg-nutri-alert/15 text-[#b45309]',
    label: 'Atenção',
  },
  fora_meta: {
    bar: 'bg-nutri-error',
    badge: 'bg-nutri-error/15 text-[#b91c1c]',
    label: 'Fora da meta',
  },
}

export function MacroSummaryBar({ totais, metas }: MacroSummaryBarProps) {
  const itens = [
    {
      key: 'calorias',
      label: 'Calorias',
      atual: totais.calorias_kcal,
      meta: metas.meta_calorica_kcal,
      unit: 'kcal',
      format: (v: number) => formatInteger(v),
    },
    {
      key: 'proteina',
      label: 'Proteínas',
      atual: totais.proteina_g,
      meta: metas.meta_proteina_g,
      unit: 'g',
      format: (v: number) => formatNumber(v, 1),
    },
    {
      key: 'carboidrato',
      label: 'Carboidratos',
      atual: totais.carboidrato_g,
      meta: metas.meta_carboidrato_g,
      unit: 'g',
      format: (v: number) => formatNumber(v, 1),
    },
    {
      key: 'gordura',
      label: 'Gorduras',
      atual: totais.gordura_g,
      meta: metas.meta_gordura_g,
      unit: 'g',
      format: (v: number) => formatNumber(v, 1),
    },
    {
      key: 'fibra',
      label: 'Fibras',
      atual: totais.fibra_g,
      meta: metas.meta_fibra_g,
      unit: 'g',
      format: (v: number) => formatNumber(v, 1),
    },
  ]

  return (
    <div
      className="sticky top-[92px] z-20 rounded-card border border-nutri-border bg-white/95 p-3.5 shadow-card backdrop-blur-md sm:p-4"
      aria-label="Resumo de aderência nutricional"
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {itens.map((item) => {
          const aderencia = calcularAderencia(item.atual, item.meta)
          const style = STATUS_STYLES[aderencia.status]
          const largura = Math.min(100, Math.max(0, aderencia.percentual))

          return (
            <div
              key={item.key}
              className="rounded-xl border border-nutri-border/80 bg-nutri-bg/50 px-3 py-2"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-bold tracking-wide text-nutri-muted uppercase">
                  {item.label}
                </span>
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums',
                    style.badge,
                  )}
                  title={style.label}
                >
                  {formatNumber(aderencia.percentual, 0)}%
                </span>
              </div>

              <p className="mt-1 text-xs font-extrabold tabular-nums text-nutri-text sm:text-sm">
                {item.format(aderencia.atual)}
                <span className="font-normal text-nutri-muted">
                  {' '}
                  / {item.format(aderencia.meta)} {item.unit}
                </span>
              </p>

              <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-nutri-border/80">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-200',
                    style.bar,
                  )}
                  style={{ width: `${largura}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
