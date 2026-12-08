'use client'

import { useEffect, useMemo, useState } from 'react'
import { Search, UtensilsCrossed } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { calcularItemTaco } from '@/lib/nutrition/calculations'
import { cn, formatInteger, formatNumber } from '@/lib/utils'
import type { TacoFood } from '@/types/nutrition'

type TacoSource = 'api' | 'fallback'

interface TacoApiResponse {
  foods?: TacoFood[]
  source?: TacoSource
  categorias?: string[]
}

function parseNumero(value: string): number | null {
  const trimmed = value.trim().replace(',', '.')
  if (!trimmed) return null
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : null
}

export function TacoQuickConverter() {
  const [q, setQ] = useState('')
  const [categoria, setCategoria] = useState('')
  const [foods, setFoods] = useState<TacoFood[]>([])
  const [categorias, setCategorias] = useState<string[]>([])
  const [source, setSource] = useState<TacoSource>('fallback')
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [selecionado, setSelecionado] = useState<TacoFood | null>(null)
  const [quantidade, setQuantidade] = useState('100')

  useEffect(() => {
    const controller = new AbortController()

    const timer = window.setTimeout(async () => {
      setLoading(true)
      setErro(null)

      try {
        const params = new URLSearchParams({ limit: '12' })
        if (q.trim()) params.set('q', q.trim())
        if (categoria) params.set('categoria', categoria)

        const response = await fetch(`/api/taco?${params.toString()}`, {
          signal: controller.signal,
        })

        if (!response.ok) throw new Error('Falha ao consultar a Tabela TACO.')

        const json = (await response.json()) as TacoApiResponse

        setFoods(Array.isArray(json.foods) ? json.foods : [])
        setSource(json.source === 'api' ? 'api' : 'fallback')
        if (Array.isArray(json.categorias) && json.categorias.length > 0) {
          setCategorias(json.categorias)
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setErro('Não foi possível carregar os alimentos da Tabela TACO.')
        setFoods([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 250)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [q, categoria])

  const quantidadeNum = parseNumero(quantidade)
  const valores = useMemo(() => {
    if (!selecionado || quantidadeNum === null || quantidadeNum <= 0) return null
    return calcularItemTaco(selecionado, quantidadeNum)
  }, [selecionado, quantidadeNum])

  const medidaRapida =
    selecionado?.medida_caseira_padrao && selecionado.gramas_medida_padrao
      ? `${selecionado.medida_caseira_padrao} (${formatInteger(
          selecionado.gramas_medida_padrao,
        )} g)`
      : null

  return (
    <Card>
      <CardHeader className="flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>Conversão rápida TACO</CardTitle>
          <p className="mt-1 text-sm text-nutri-muted">
            Busque um alimento e veja os valores proporcionais à quantidade
            servida.
          </p>
        </div>
        <Badge tone={source === 'api' ? 'ai' : 'neutral'}>
          {source === 'api' ? 'API TACO' : 'Catálogo local'}
        </Badge>
      </CardHeader>

      <CardContent className="grid gap-5 lg:grid-cols-[1.05fr_1fr]">
        {/* Busca */}
        <div className="space-y-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_150px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-nutri-muted"
                strokeWidth={1.75}
                aria-hidden
              />
              <Input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Buscar alimento (ex.: arroz)"
                className="pl-9"
                aria-label="Buscar alimento na Tabela TACO"
              />
            </div>
            <Select
              value={categoria}
              onChange={(event) => setCategoria(event.target.value)}
              aria-label="Filtrar por categoria"
            >
              <option value="">Todas as categorias</option>
              {categorias.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </div>

          <div className="max-h-64 space-y-1 overflow-y-auto rounded-xl border border-nutri-border bg-nutri-bg/40 p-1.5 scrollbar-thin">
            {loading ? (
              <div className="space-y-1.5 p-1" aria-busy="true" aria-label="Carregando alimentos">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-3 rounded-lg px-2.5 py-2"
                  >
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <Skeleton className="h-3.5 w-3/4" />
                      <Skeleton className="h-2.5 w-1/3" />
                    </div>
                    <Skeleton className="h-3.5 w-14 shrink-0" />
                  </div>
                ))}
              </div>
            ) : erro ? (
              <p className="px-3 py-6 text-center text-xs text-nutri-error">
                {erro}
              </p>
            ) : foods.length === 0 ? (
              <p className="px-3 py-6 text-center text-xs text-nutri-muted">
                Nenhum alimento encontrado para esta busca.
              </p>
            ) : (
              foods.map((food) => {
                const ativo = selecionado?.id === food.id

                return (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => setSelecionado(food)}
                    aria-pressed={ativo}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-[background-color,color,transform] duration-150 nutri-spring active:scale-[0.99]',
                      ativo
                        ? 'bg-nutri-primary text-white'
                        : 'hover:bg-white hover:text-nutri-primary',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">
                        {food.nome}
                      </span>
                      <span
                        className={cn(
                          'block truncate text-[11px]',
                          ativo ? 'text-white/70' : 'text-nutri-muted',
                        )}
                      >
                        {food.categoria}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold tabular-nums">
                      {formatInteger(food.energia_kcal)} kcal
                    </span>
                  </button>
                )
              })
            )}
          </div>

          <p className="text-[11px] leading-snug tabular-nums text-nutri-muted">
            Valores de referência por 100 g. A busca usa a API externa quando
            configurada e o catálogo curado TACO 4ª ed. como fallback.
          </p>
        </div>

        {/* Detalhe e conversão */}
        <div className="rounded-xl border border-nutri-border bg-nutri-bg/50 p-4">
          {selecionado ? (
            <div className="space-y-4">
              <div>
                <p className="nutri-label">Alimento selecionado</p>
                <p className="mt-1 text-sm font-bold text-nutri-text">
                  {selecionado.nome}
                </p>
                <p className="text-[11px] tabular-nums text-nutri-muted">
                  {selecionado.categoria} · por 100 g
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="quantidade-taco">Quantidade (g)</Label>
                <div className="flex gap-2">
                  <Input
                    id="quantidade-taco"
                    type="number"
                    inputMode="decimal"
                    min={1}
                    step={5}
                    value={quantidade}
                    onChange={(event) => setQuantidade(event.target.value)}
                    className="max-w-32 tabular-nums"
                  />
                  {medidaRapida ? (
                    <button
                      type="button"
                      onClick={() =>
                        setQuantidade(String(selecionado.gramas_medida_padrao))
                      }
                      className="rounded-control border border-nutri-border bg-white px-3 text-xs font-semibold tabular-nums text-nutri-primary transition-[border-color,background-color,transform] duration-150 nutri-spring hover:border-nutri-secondary active:scale-[0.99]"
                    >
                      1 {medidaRapida}
                    </button>
                  ) : null}
                </div>
              </div>

              {valores ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {[
                    {
                      label: 'Calorias',
                      valor: `${formatNumber(valores.calorias_kcal)} kcal`,
                    },
                    {
                      label: 'Proteínas',
                      valor: `${formatNumber(valores.proteina_g)} g`,
                    },
                    {
                      label: 'Carboidratos',
                      valor: `${formatNumber(valores.carboidrato_g)} g`,
                    },
                    {
                      label: 'Gorduras',
                      valor: `${formatNumber(valores.gordura_g)} g`,
                    },
                    {
                      label: 'Fibras',
                      valor: `${formatNumber(valores.fibra_g)} g`,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-nutri-border bg-white px-3 py-2"
                    >
                      <p className="text-[10px] font-semibold tracking-wide text-nutri-muted uppercase">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-nutri-text">
                        {item.valor}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-nutri-muted">
                  Informe uma quantidade válida em gramas.
                </p>
              )}
            </div>
          ) : (
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-nutri-primary">
                <UtensilsCrossed className="h-5 w-5" strokeWidth={1.75} aria-hidden />
              </span>
              <p className="text-sm font-semibold text-nutri-text">
                Selecione um alimento
              </p>
              <p className="max-w-xs text-[11px] leading-relaxed text-nutri-muted">
                Escolha um item da lista para calcular calorias e
                macronutrientes na porção desejada.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
