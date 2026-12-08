'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus, Search, UtensilsCrossed } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { calcularItemTaco, round1 } from '@/lib/nutrition/calculations'
import {
  converterMedidaParaGramas,
  formatarMedidaCaseira,
  obterMedidasCaseiras,
} from '@/lib/nutrition/household-measures'
import { cn, formatInteger, formatNumber } from '@/lib/utils'
import type { SubstituicaoItem } from '@/types/database'
import type { TacoFood } from '@/types/nutrition'

export interface NovoItemRefeicao {
  taco_id: string | null
  alimento_nome: string
  categoria_taco: string | null
  quantidade_g: number
  medida_caseira: string | null
  calorias_kcal: number
  proteina_g: number
  carboidrato_g: number
  gordura_g: number
  fibra_g: number
  substituicoes: SubstituicaoItem[]
}

interface TacoApiResponse {
  foods?: TacoFood[]
  source?: 'api' | 'fallback'
  categorias?: string[]
  error?: string
}

interface TacoFoodSearchModalProps {
  open: boolean
  mealName?: string
  onClose: () => void
  onAddItem: (item: NovoItemRefeicao) => void
}

function parseQuantidade(value: string): number | null {
  const normalized = value.trim().replace(',', '.')
  if (!normalized) return null
  const num = Number(normalized)
  return Number.isFinite(num) && num > 0 ? num : null
}

export function TacoFoodSearchModal({
  open,
  mealName,
  onClose,
  onAddItem,
}: TacoFoodSearchModalProps) {
  const [q, setQ] = useState('')
  const [categoria, setCategoria] = useState('')
  const [foods, setFoods] = useState<TacoFood[]>([])
  const [categorias, setCategorias] = useState<string[]>([])
  const [source, setSource] = useState<'api' | 'fallback'>('fallback')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [selectedFood, setSelectedFood] = useState<TacoFood | null>(null)
  const [unidadeId, setUnidadeId] = useState('g')
  const [quantidade, setQuantidade] = useState('100')
  const [medidaCaseira, setMedidaCaseira] = useState('')

  useEffect(() => {
    if (!open) return

    const controller = new AbortController()
    const delay = q.trim() || categoria ? 250 : 0

    const timer = window.setTimeout(async () => {
      setLoading(true)
      setErro(null)

      try {
        const params = new URLSearchParams({ limit: '30' })
        if (q.trim()) params.set('q', q.trim())
        if (categoria) params.set('categoria', categoria)

        const response = await fetch(`/api/taco?${params.toString()}`, {
          signal: controller.signal,
        })

        const json = (await response.json().catch(() => ({}))) as TacoApiResponse
        if (!response.ok) {
          throw new Error(json.error || 'Falha ao consultar a Tabela TACO.')
        }

        setFoods(Array.isArray(json.foods) ? json.foods : [])
        setSource(json.source === 'api' ? 'api' : 'fallback')
        if (Array.isArray(json.categorias) && json.categorias.length > 0) {
          setCategorias(json.categorias)
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
        setErro(
          error instanceof Error
            ? error.message
            : 'Não foi possível carregar os alimentos da Tabela TACO.',
        )
        setFoods([])
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, delay)

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [open, q, categoria])

  const medidasDisponiveis = useMemo(() => {
    if (!selectedFood) return []
    return obterMedidasCaseiras(selectedFood.nome, selectedFood.categoria, {
      label: selectedFood.medida_caseira_padrao,
      gramas: selectedFood.gramas_medida_padrao,
    })
  }, [selectedFood])

  const medidaAtiva = useMemo(
    () => medidasDisponiveis.find((m) => m.id === unidadeId) ?? null,
    [medidasDisponiveis, unidadeId],
  )

  const quantidadeInputNum = parseQuantidade(quantidade)

  const quantidadeGramas = useMemo(() => {
    if (quantidadeInputNum === null) return null
    return medidaAtiva
      ? converterMedidaParaGramas(quantidadeInputNum, medidaAtiva.gramas)
      : round1(quantidadeInputNum)
  }, [quantidadeInputNum, medidaAtiva])

  const valores = useMemo(() => {
    if (!selectedFood || quantidadeGramas === null || quantidadeGramas <= 0) {
      return null
    }
    return calcularItemTaco(selectedFood, quantidadeGramas)
  }, [selectedFood, quantidadeGramas])

  const previewMedida = useMemo(() => {
    if (
      !medidaAtiva ||
      quantidadeInputNum === null ||
      quantidadeGramas === null ||
      quantidadeGramas <= 0
    ) {
      return null
    }
    const gramasTexto = Number.isInteger(quantidadeGramas)
      ? formatInteger(quantidadeGramas)
      : formatNumber(quantidadeGramas, 1)
    return `${formatarMedidaCaseira(quantidadeInputNum, medidaAtiva)} (${gramasTexto}g)`
  }, [medidaAtiva, quantidadeInputNum, quantidadeGramas])

  function selecionarAlimento(food: TacoFood) {
    setSelectedFood(food)
    setUnidadeId('g')
    setQuantidade(String(food.gramas_medida_padrao ?? 100))
    setMedidaCaseira(food.medida_caseira_padrao ?? '')
  }

  function handleUnidadeChange(novoUnidadeId: string) {
    const novaMedida =
      medidasDisponiveis.find((m) => m.id === novoUnidadeId) ?? null
    const gramasAtuais = quantidadeGramas

    setUnidadeId(novoUnidadeId)

    if (!novaMedida) {
      if (gramasAtuais !== null && gramasAtuais > 0) {
        setQuantidade(String(gramasAtuais))
      }
      return
    }

    if (gramasAtuais !== null && gramasAtuais > 0) {
      const novaQtdRaw = round1(gramasAtuais / novaMedida.gramas)
      const novaQtd = novaQtdRaw > 0 ? novaQtdRaw : 1
      setQuantidade(String(novaQtd))
      setMedidaCaseira(formatarMedidaCaseira(novaQtd, novaMedida))
    } else {
      setQuantidade('1')
      setMedidaCaseira(formatarMedidaCaseira(1, novaMedida))
    }
  }

  function handleQuantidadeChange(rawValue: string) {
    setQuantidade(rawValue)
    if (!medidaAtiva) return
    const parsed = parseQuantidade(rawValue)
    if (parsed !== null) {
      setMedidaCaseira(formatarMedidaCaseira(parsed, medidaAtiva))
    }
  }

  function handleConfirm() {
    if (
      !selectedFood ||
      quantidadeGramas === null ||
      quantidadeGramas <= 0 ||
      !valores
    ) {
      return
    }

    const medidaFinal =
      medidaCaseira.trim() ||
      (medidaAtiva && quantidadeInputNum !== null
        ? formatarMedidaCaseira(quantidadeInputNum, medidaAtiva)
        : null)

    onAddItem({
      taco_id: selectedFood.id,
      alimento_nome: selectedFood.nome,
      categoria_taco: selectedFood.categoria,
      quantidade_g: quantidadeGramas,
      medida_caseira: medidaFinal,
      calorias_kcal: valores.calorias_kcal,
      proteina_g: valores.proteina_g,
      carboidrato_g: valores.carboidrato_g,
      gordura_g: valores.gordura_g,
      fibra_g: valores.fibra_g,
      substituicoes: [],
    })
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Adicionar alimento TACO"
      description={mealName ? `Refeição: ${mealName}` : undefined}
      badge={
        <Badge tone={source === 'api' ? 'ai' : 'neutral'}>
          {source === 'api' ? 'API TACO' : 'Catálogo TACO'}
        </Badge>
      }
      maxWidth="4xl"
      closeLabel="Fechar busca TACO"
      footer={
        <div className="flex w-full items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            size="sm"
            onClick={handleConfirm}
            disabled={!selectedFood || quantidadeGramas === null || quantidadeGramas <= 0}
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Adicionar à refeição
          </Button>
        </div>
      }
    >
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        {/* Coluna de busca */}
        <div className="flex flex-col gap-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_180px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-nutri-muted"
                strokeWidth={1.75}
                aria-hidden
              />
              <Input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder="Buscar alimento (ex.: frango, arroz)"
                className="pl-9"
                autoFocus
                aria-label="Buscar alimento TACO"
              />
            </div>
            <Select
              value={categoria}
              onChange={(event) => setCategoria(event.target.value)}
              aria-label="Filtrar por categoria TACO"
            >
              <option value="">Todas as categorias</option>
              {categorias.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="max-h-80 flex-1 space-y-1 overflow-y-auto rounded-xl border border-nutri-border bg-nutri-bg/50 p-1.5 scrollbar-thin">
            {loading ? (
              <div className="space-y-1.5 p-1" aria-label="Carregando alimentos">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="rounded-lg border border-nutri-border/60 bg-nutri-card px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Skeleton className="h-4 w-48" />
                      <Skeleton className="h-3.5 w-16" />
                    </div>
                    <Skeleton className="mt-1.5 h-3 w-56" />
                  </div>
                ))}
              </div>
            ) : erro ? (
              <p className="px-3 py-8 text-center text-xs text-nutri-error">
                {erro}
              </p>
            ) : foods.length === 0 ? (
              <p className="px-3 py-8 text-center text-xs text-nutri-muted">
                Nenhum alimento encontrado para esta busca.
              </p>
            ) : (
              foods.map((food) => {
                const ativo = selectedFood?.id === food.id
                return (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => selecionarAlimento(food)}
                    aria-pressed={ativo}
                    className={cn(
                      'w-full rounded-lg px-3 py-2 text-left transition-[transform,background-color,color] duration-150 nutri-spring active:scale-[0.99]',
                      ativo
                        ? 'bg-nutri-primary text-white'
                        : 'hover:bg-nutri-card hover:text-nutri-primary',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold">{food.nome}</span>
                      <span className="shrink-0 text-xs font-bold tabular-nums">
                        {formatInteger(food.energia_kcal)} kcal
                      </span>
                    </div>
                    <div
                      className={cn(
                        'mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] tabular-nums',
                        ativo ? 'text-white/80' : 'text-nutri-muted',
                      )}
                    >
                      <span>
                        P {formatNumber(food.proteina_g, 1)}g · C{' '}
                        {formatNumber(food.carboidrato_g, 1)}g · G{' '}
                        {formatNumber(food.gordura_g, 1)}g (100g)
                      </span>
                      {food.medida_caseira_padrao && (
                        <span>
                          · Padrão: {food.medida_caseira_padrao}
                          {food.gramas_medida_padrao
                            ? ` (${formatInteger(food.gramas_medida_padrao)}g)`
                            : ''}
                        </span>
                      )}
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Coluna de porção e cálculo ao vivo */}
        <div className="flex flex-col justify-between rounded-xl border border-nutri-border bg-nutri-bg/50 p-4">
          {selectedFood ? (
            <div className="space-y-4">
              <div>
                <p className="nutri-label">Alimento selecionado</p>
                <p className="mt-1 text-sm font-bold text-nutri-text">
                  {selectedFood.nome}
                </p>
                <p className="text-[11px] text-nutri-muted">
                  {selectedFood.categoria} · Valores base por 100 g
                </p>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="taco-modal-qtd">
                    {medidaAtiva ? 'Quantidade' : 'Quantidade (g)'}
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="taco-modal-qtd"
                      type="number"
                      inputMode="decimal"
                      min={medidaAtiva ? 0.1 : 1}
                      step="any"
                      value={quantidade}
                      onChange={(event) => handleQuantidadeChange(event.target.value)}
                      className="w-24 shrink-0 tabular-nums"
                    />
                    <Select
                      id="taco-modal-unidade"
                      value={unidadeId}
                      onChange={(event) => handleUnidadeChange(event.target.value)}
                      aria-label="Unidade de medida"
                      className="min-w-0 flex-1"
                    >
                      <option value="g">Gramas (g)</option>
                      {medidasDisponiveis.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  {previewMedida && (
                    <p className="text-xs font-semibold tabular-nums text-nutri-primary">
                      {previewMedida}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="taco-modal-medida">Medida caseira</Label>
                  <Input
                    id="taco-modal-medida"
                    value={medidaCaseira}
                    onChange={(event) => setMedidaCaseira(event.target.value)}
                    placeholder="Ex.: 1 unidade média"
                  />
                </div>
              </div>

              {valores ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {[
                    {
                      label: 'Calorias',
                      valor: `${formatNumber(valores.calorias_kcal, 1)} kcal`,
                    },
                    {
                      label: 'Proteínas',
                      valor: `${formatNumber(valores.proteina_g, 1)} g`,
                    },
                    {
                      label: 'Carboidratos',
                      valor: `${formatNumber(valores.carboidrato_g, 1)} g`,
                    },
                    {
                      label: 'Gorduras',
                      valor: `${formatNumber(valores.gordura_g, 1)} g`,
                    },
                    {
                      label: 'Fibras',
                      valor: `${formatNumber(valores.fibra_g, 1)} g`,
                    },
                  ].map((macro) => (
                    <div
                      key={macro.label}
                      className="rounded-lg border border-nutri-border bg-nutri-card px-3 py-2"
                    >
                      <p className="text-[10px] font-bold tracking-wide text-nutri-muted uppercase">
                        {macro.label}
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-nutri-text">
                        {macro.valor}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-nutri-error">
                  Informe uma quantidade maior que zero.
                </p>
              )}
            </div>
          ) : (
            <div className="flex min-h-48 flex-1 flex-col items-center justify-center gap-2 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-nutri-card text-nutri-primary shadow-xs">
                <UtensilsCrossed className="h-5 w-5" strokeWidth={1.75} aria-hidden />
              </span>
              <p className="text-sm font-semibold text-nutri-text">
                Selecione um alimento na lista
              </p>
              <p className="max-w-xs text-xs text-nutri-muted">
                Ajuste a gramatura e a medida caseira para ver o cálculo
                proporcional antes de adicionar.
              </p>
            </div>
          )}
        </div>
      </div>
    </Dialog>
  )
}
