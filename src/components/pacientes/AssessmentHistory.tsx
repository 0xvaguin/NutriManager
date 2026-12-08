import {
  ChevronDown,
  ClipboardList,
  Droplets,
  Minus,
  Scale,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import {
  formatDate,
  formatInteger,
  formatKcal,
  formatNumber,
} from '@/lib/utils'
import type { Avaliacao } from '@/types/database'

interface AssessmentHistoryProps {
  avaliacoes: Avaliacao[]
}

function EvolucaoPeso({ avaliacoes }: { avaliacoes: Avaliacao[] }) {
  const serie = [...avaliacoes].reverse().map((item) => Number(item.peso_kg))
  if (serie.length < 2) return null

  const largura = 320
  const altura = 96
  const margem = 10
  const minimo = Math.min(...serie)
  const maximo = Math.max(...serie)
  const intervalo = maximo - minimo || 1

  const pontos = serie.map((valor, indice) => {
    const x = margem + (indice * (largura - margem * 2)) / (serie.length - 1)
    const y =
      altura - margem - ((valor - minimo) / intervalo) * (altura - margem * 2)
    return { x, y }
  })

  return (
    <div className="rounded-xl border border-nutri-border bg-nutri-bg p-3">
      <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-nutri-muted">
        <span className="font-semibold tracking-wide uppercase">
          Evolução do peso
        </span>
        <span className="tabular-nums">
          {formatNumber(serie[0])} kg → {formatNumber(serie[serie.length - 1])} kg
        </span>
      </div>
      <svg
        viewBox={`0 0 ${largura} ${altura}`}
        className="mt-1 h-24 w-full text-nutri-secondary"
        role="img"
        aria-label="Evolução do peso ao longo das avaliações"
      >
        <polyline
          points={pontos.map((ponto) => `${ponto.x.toFixed(1)},${ponto.y.toFixed(1)}`).join(' ')}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {pontos.map((ponto, indice) => (
          <circle
            key={indice}
            cx={ponto.x}
            cy={ponto.y}
            r="2.5"
            fill="currentColor"
          />
        ))}
      </svg>
    </div>
  )
}

function Variacao({
  valor,
  unidade,
  positivoRuim = false,
}: {
  valor: number | null
  unidade: string
  positivoRuim?: boolean
}) {
  if (valor === null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-nutri-muted">
        <Minus className="h-3 w-3" strokeWidth={1.75} aria-hidden />
        Primeira avaliação
      </span>
    )
  }

  if (Math.abs(valor) < 0.05) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-nutri-muted">
        <Minus className="h-3 w-3" strokeWidth={1.75} aria-hidden />
        Sem alteração
      </span>
    )
  }

  const positivo = valor > 0
  const bom = positivoRuim ? !positivo : positivo

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
        bom ? 'text-nutri-success' : 'text-nutri-alert'
      }`}
    >
      {positivo ? (
        <TrendingUp className="h-3 w-3" strokeWidth={1.75} aria-hidden />
      ) : (
        <TrendingDown className="h-3 w-3" strokeWidth={1.75} aria-hidden />
      )}
      {positivo ? '+' : ''}
      {formatNumber(valor)} {unidade}
    </span>
  )
}

/** Histórico completo com evolução de peso e metas calóricas. */
export function AssessmentHistory({ avaliacoes }: AssessmentHistoryProps) {
  if (avaliacoes.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Histórico de avaliações</CardTitle>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={ClipboardList}
            title="Nenhuma avaliação registrada"
            description="Registre a primeira avaliação antropométrica para acompanhar peso, IMC e metas calóricas ao longo do tempo."
          />
        </CardContent>
      </Card>
    )
  }

  const atual = avaliacoes[0]
  const anterior = avaliacoes[1]

  const variacaoPeso = anterior
    ? Number(atual.peso_kg) - Number(anterior.peso_kg)
    : null
  const variacaoImc = anterior ? Number(atual.imc) - Number(anterior.imc) : null
  const variacaoMeta = anterior
    ? Number(atual.meta_calorica_kcal) - Number(anterior.meta_calorica_kcal)
    : null

  const observacoes = avaliacoes.filter((avaliacao) => avaliacao.observacoes)

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle>Histórico de avaliações</CardTitle>
          <p className="mt-1 text-sm tabular-nums text-nutri-muted">
            {avaliacoes.length}{' '}
            {avaliacoes.length === 1 ? 'avaliação registrada' : 'avaliações registradas'}
          </p>
        </div>
        <Badge tone="primary">
          <Scale className="h-3 w-3" strokeWidth={1.75} aria-hidden />
          {formatNumber(Number(atual.peso_kg))} kg atuais
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-nutri-border bg-nutri-card p-3">
            <p className="nutri-label">Peso</p>
            <p className="mt-1 text-xl font-bold tracking-[-0.02em] tabular-nums text-nutri-text">
              {formatNumber(Number(atual.peso_kg))} kg
            </p>
            <Variacao valor={variacaoPeso} unidade="kg" positivoRuim />
          </div>

          <div className="rounded-xl border border-nutri-border bg-nutri-card p-3">
            <p className="nutri-label">IMC</p>
            <p className="mt-1 text-xl font-bold tracking-[-0.02em] tabular-nums text-nutri-text">
              {formatNumber(Number(atual.imc))}
            </p>
            <p className="mt-0.5 text-xs text-nutri-muted">
              {atual.classificacao_imc}
            </p>
            <Variacao valor={variacaoImc} unidade="pts" positivoRuim />
          </div>

          <div className="rounded-xl border border-nutri-border bg-nutri-card p-3">
            <p className="nutri-label">Meta calórica</p>
            <p className="mt-1 text-xl font-bold tracking-[-0.02em] tabular-nums text-nutri-text">
              {formatKcal(Number(atual.meta_calorica_kcal))}
            </p>
            <Variacao valor={variacaoMeta} unidade="kcal" />
          </div>
        </div>

        <EvolucaoPeso avaliacoes={avaliacoes} />

        <div className="overflow-x-auto rounded-xl border border-nutri-border bg-nutri-card">
          <table className="w-full min-w-[860px] border-collapse text-sm">
            <thead>
              <tr className="bg-nutri-surface text-left text-[11px] font-bold tracking-wide text-nutri-muted uppercase">
                <th className="px-3 py-2.5">Data</th>
                <th className="px-3 py-2.5">Peso</th>
                <th className="px-3 py-2.5">IMC</th>
                <th className="px-3 py-2.5">TMB</th>
                <th className="px-3 py-2.5">GET</th>
                <th className="px-3 py-2.5">Meta</th>
                <th className="px-3 py-2.5">P / C / G</th>
                <th className="px-3 py-2.5">Fibras</th>
                <th className="px-3 py-2.5">Água</th>
              </tr>
            </thead>
            <tbody>
              {avaliacoes.map((avaliacao) => (
                <tr
                  key={avaliacao.id}
                  className="border-t border-nutri-border/70 align-top"
                >
                  <td className="px-3 py-2.5 font-medium whitespace-nowrap tabular-nums text-nutri-text">
                    {formatDate(avaliacao.data_avaliacao)}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums text-nutri-text">
                    {formatNumber(Number(avaliacao.peso_kg))} kg
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="block tabular-nums text-nutri-text">
                      {formatNumber(Number(avaliacao.imc))}
                    </span>
                    <span className="block text-[11px] text-nutri-muted">
                      {avaliacao.classificacao_imc}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 tabular-nums text-nutri-text">
                    {formatInteger(Number(avaliacao.tmb_kcal))}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums text-nutri-text">
                    {formatInteger(Number(avaliacao.get_kcal))}
                  </td>
                  <td className="px-3 py-2.5 font-semibold tabular-nums text-nutri-primary">
                    {formatInteger(Number(avaliacao.meta_calorica_kcal))}
                  </td>
                  <td className="px-3 py-2.5 tabular-nums whitespace-nowrap text-nutri-text">
                    {formatNumber(Number(avaliacao.meta_proteina_g))} /{' '}
                    {formatNumber(Number(avaliacao.meta_carboidrato_g))} /{' '}
                    {formatNumber(Number(avaliacao.meta_gordura_g))} g
                  </td>
                  <td className="px-3 py-2.5 tabular-nums text-nutri-text">
                    {formatNumber(Number(avaliacao.meta_fibra_g))} g
                  </td>
                  <td className="px-3 py-2.5 tabular-nums whitespace-nowrap text-nutri-text">
                    <span className="inline-flex items-center gap-1">
                      <Droplets
                        className="h-3 w-3 text-nutri-muted"
                        strokeWidth={1.75}
                        aria-hidden
                      />
                      {formatInteger(Number(avaliacao.meta_agua_ml))} ml
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {observacoes.length > 0 && (
          <details className="group rounded-xl border border-nutri-border bg-nutri-bg">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3.5 py-2.5 select-none transition-[transform,background-color] duration-150 nutri-spring hover:bg-nutri-surface/60 active:scale-[0.995]">
              <span className="nutri-label tabular-nums">
                Observações das consultas ({observacoes.length})
              </span>
              <ChevronDown
                className="h-4 w-4 text-nutri-muted transition-transform duration-150 nutri-spring group-open:rotate-180"
                strokeWidth={1.75}
                aria-hidden
              />
            </summary>
            <ul className="space-y-2 border-t border-nutri-border px-3.5 py-3">
              {observacoes.map((avaliacao) => (
                <li
                  key={avaliacao.id}
                  className="rounded-lg border border-nutri-border bg-nutri-card px-3 py-2 text-xs leading-relaxed text-nutri-muted"
                >
                  <span className="font-semibold tabular-nums text-nutri-text">
                    {formatDate(avaliacao.data_avaliacao)}:
                  </span>{' '}
                  {avaliacao.observacoes}
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  )
}
