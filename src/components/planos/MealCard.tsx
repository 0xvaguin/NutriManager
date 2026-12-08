'use client'

import { useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { calcularTotaisItens, round1 } from '@/lib/nutrition/calculations'
import { formatInteger, formatNumber } from '@/lib/utils'
import type { SubstituicaoItem } from '@/types/database'
import type { AiMealReplacement } from '@/types/nutrition'

export interface BuilderRefeicaoItem {
  id: string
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
  ordem: number
}

export interface BuilderRefeicao {
  id: string
  nome: string
  horario: string
  ordem: number
  observacoes: string | null
  itens: BuilderRefeicaoItem[]
}

interface MealCardProps {
  refeicao: BuilderRefeicao
  isFirst: boolean
  isLast: boolean
  restricoesAlimentares: string[]
  alergias: string[]
  onUpdateMeal: (
    mealId: string,
    patch: Partial<Pick<BuilderRefeicao, 'nome' | 'horario' | 'observacoes'>>,
  ) => void
  onMoveMeal: (mealId: string, direction: 'up' | 'down') => void
  onRemoveMeal: (mealId: string) => void
  onOpenFoodModal: (mealId: string) => void
  onUpdateItem: (
    mealId: string,
    itemId: string,
    updater: (item: BuilderRefeicaoItem) => BuilderRefeicaoItem,
  ) => void
  onRemoveItem: (mealId: string, itemId: string) => void
}

interface MealItemRowProps {
  item: BuilderRefeicaoItem
  restricoesAlimentares: string[]
  alergias: string[]
  onUpdate: (updater: (item: BuilderRefeicaoItem) => BuilderRefeicaoItem) => void
  onRemove: () => void
}

function MealItemRow({
  item,
  restricoesAlimentares,
  alergias,
  onUpdate,
  onRemove,
}: MealItemRowProps) {
  const [qtdInput, setQtdInput] = useState(String(item.quantidade_g))
  const [loadingAi, setLoadingAi] = useState(false)
  const [aiError, setAiError] = useState<string | null>(null)
  const [aiSuggestions, setAiSuggestions] = useState<
    AiMealReplacement['substituicoes'] | null
  >(null)

  useEffect(() => {
    setQtdInput(String(item.quantidade_g))
  }, [item.quantidade_g])

  function handleQuantidadeChange(rawValue: string) {
    setQtdInput(rawValue)
    const normalized = rawValue.trim().replace(',', '.')
    const novaQtd = Number(normalized)
    if (!Number.isFinite(novaQtd) || novaQtd <= 0) return

    onUpdate((current) => {
      const qtdAnterior = current.quantidade_g
      if (!Number.isFinite(qtdAnterior) || qtdAnterior <= 0) {
        return { ...current, quantidade_g: novaQtd }
      }
      const razao = novaQtd / qtdAnterior
      return {
        ...current,
        quantidade_g: novaQtd,
        calorias_kcal: round1(current.calorias_kcal * razao),
        proteina_g: round1(current.proteina_g * razao),
        carboidrato_g: round1(current.carboidrato_g * razao),
        gordura_g: round1(current.gordura_g * razao),
        fibra_g: round1(current.fibra_g * razao),
      }
    })
  }

  function handleQuantidadeBlur() {
    const parsed = Number(qtdInput.trim().replace(',', '.'))
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setQtdInput(String(item.quantidade_g))
    }
  }

  async function handleBuscarSubstituicoes() {
    setLoadingAi(true)
    setAiError(null)

    try {
      const response = await fetch('/api/ia/substituir-alimento', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alimento: {
            alimento_nome: item.alimento_nome,
            quantidade_g: item.quantidade_g,
            calorias_kcal: item.calorias_kcal,
            proteina_g: item.proteina_g,
            carboidrato_g: item.carboidrato_g,
            gordura_g: item.gordura_g,
          },
          restricoes_alimentares: restricoesAlimentares,
          alergias,
        }),
      })

      const json = (await response.json().catch(() => null)) as
        | { substituicao?: AiMealReplacement; error?: string }
        | null

      if (!response.ok) {
        setAiError(
          json?.error ||
            'Não foi possível sugerir substituições com a IA no momento.',
        )
        return
      }

      const lista = json?.substituicao?.substituicoes
      if (!Array.isArray(lista) || lista.length === 0) {
        setAiError('A IA não retornou opções de substituição.')
        return
      }

      setAiSuggestions(lista)
    } catch {
      setAiError('Falha de conexão ao consultar substituições por IA.')
    } finally {
      setLoadingAi(false)
    }
  }

  function salvarSubstituicao(
    sub: AiMealReplacement['substituicoes'][number],
  ) {
    onUpdate((current) => {
      const jaExiste = current.substituicoes.some(
        (existente) =>
          existente.alimento_nome.trim().toLowerCase() ===
          sub.alimento_nome.trim().toLowerCase(),
      )
      if (jaExiste) return current

      return {
        ...current,
        substituicoes: [
          ...current.substituicoes,
          {
            alimento_nome: sub.alimento_nome,
            quantidade_g: sub.quantidade_g,
            medida_caseira: sub.medida_caseira,
            motivo_equivalencia: sub.motivo_equivalencia,
          },
        ],
      }
    })
  }

  function salvarTodasSubstituicoes() {
    if (!aiSuggestions) return
    for (const sub of aiSuggestions) {
      salvarSubstituicao(sub)
    }
  }

  function trocarAlimentoPrincipal(
    sub: AiMealReplacement['substituicoes'][number],
  ) {
    onUpdate((current) => ({
      ...current,
      taco_id: null,
      categoria_taco: null,
      alimento_nome: sub.alimento_nome,
      quantidade_g: sub.quantidade_g,
      medida_caseira: sub.medida_caseira,
    }))
    setAiSuggestions(null)
  }

  function removerSubstituicaoSalva(index: number) {
    onUpdate((current) => ({
      ...current,
      substituicoes: current.substituicoes.filter((_, idx) => idx !== index),
    }))
  }

  return (
    <div className="rounded-xl border border-nutri-border bg-nutri-bg/45 p-3 transition-colors hover:border-nutri-secondary/60">
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        {/* Nome e categoria */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-nutri-text">
            {item.alimento_nome}
          </p>
          <p className="mt-0.5 text-[11px] tabular-nums text-nutri-muted">
            {formatInteger(item.calorias_kcal)} kcal · P{' '}
            {formatNumber(item.proteina_g, 1)}g · C{' '}
            {formatNumber(item.carboidrato_g, 1)}g · G{' '}
            {formatNumber(item.gordura_g, 1)}g
            {item.categoria_taco ? ` · ${item.categoria_taco}` : ''}
          </p>
        </div>

        {/* Controles inline de porção e ações */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1">
            <Input
              type="number"
              inputMode="decimal"
              min={1}
              step="any"
              value={qtdInput}
              onChange={(event) => handleQuantidadeChange(event.target.value)}
              onBlur={handleQuantidadeBlur}
              aria-label={`Quantidade em gramas de ${item.alimento_nome}`}
              className="h-9 w-20 px-2.5 text-right text-xs font-semibold tabular-nums"
            />
            <span className="text-xs font-medium text-nutri-muted">g</span>
          </div>

          <Input
            value={item.medida_caseira ?? ''}
            onChange={(event) =>
              onUpdate((current) => ({
                ...current,
                medida_caseira: event.target.value || null,
              }))
            }
            placeholder="Medida caseira"
            aria-label={`Medida caseira de ${item.alimento_nome}`}
            className="h-9 w-40 px-2.5 text-xs"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={handleBuscarSubstituicoes}
            disabled={loadingAi}
            className="h-9 border-nutri-ai/30 px-2.5 text-xs text-nutri-ai hover:border-nutri-ai hover:bg-[#ccfbf1]/40 hover:text-nutri-ai"
            title="Sugerir substituições equivalentes com IA"
          >
            {loadingAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.75} aria-hidden />
            ) : (
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
            )}
            Substituir IA
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={onRemove}
            aria-label={`Remover ${item.alimento_nome}`}
            className="h-9 w-9 text-nutri-muted hover:bg-[#fde8e8] hover:text-nutri-error"
          >
            <Trash2 className="h-4 w-4" strokeWidth={1.75} />
          </Button>
        </div>
      </div>

      {/* Substituições já salvas no item */}
      {item.substituicoes.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-nutri-border/70 pt-2">
          {item.substituicoes.map((sub, idx) => (
            <span
              key={`${sub.alimento_nome}-${idx}`}
              title={sub.motivo_equivalencia || undefined}
              className="inline-flex items-center gap-1.5 rounded-lg border border-nutri-border bg-nutri-card px-2.5 py-1 text-[11px] text-nutri-text"
            >
              <span className="font-semibold text-nutri-primary">Subst.:</span>
              <span className="tabular-nums">
                {sub.alimento_nome} ({formatNumber(sub.quantidade_g, 0)}g
                {sub.medida_caseira ? ` · ${sub.medida_caseira}` : ''})
              </span>
              <button
                type="button"
                onClick={() => removerSubstituicaoSalva(idx)}
                aria-label={`Remover substituição ${sub.alimento_nome}`}
                className="text-nutri-muted transition-[transform,color] duration-150 nutri-spring hover:text-nutri-error active:scale-[0.98]"
              >
                <X className="h-3 w-3" strokeWidth={1.75} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Erro de substituição IA */}
      {aiError && (
        <p className="mt-2 rounded-lg bg-[#fde8e8] px-3 py-1.5 text-xs text-[#991b1b]">
          {aiError}
        </p>
      )}

      {/* Painel compacto com as 3 substituições sugeridas */}
      {aiSuggestions && (
        <div className="mt-2.5 space-y-2 rounded-xl border border-nutri-ai/25 bg-[#e6f7f5]/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-xs font-bold text-nutri-ai">
              <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
              Substituições equivalentes sugeridas pela IA
            </p>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={salvarTodasSubstituicoes}
                className="h-7 px-2 text-[11px]"
              >
                <Plus className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                Salvar todas
              </Button>
              <button
                type="button"
                onClick={() => setAiSuggestions(null)}
                aria-label="Fechar sugestões da IA"
                className="rounded p-1 text-nutri-muted transition-[transform,background-color,color] duration-150 nutri-spring hover:bg-nutri-card hover:text-nutri-text active:scale-[0.98]"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          <div className="grid gap-2 md:grid-cols-3">
            {aiSuggestions.map((sub, idx) => {
              const jaSalva = item.substituicoes.some(
                (s) =>
                  s.alimento_nome.trim().toLowerCase() ===
                  sub.alimento_nome.trim().toLowerCase(),
              )

              return (
                <div
                  key={`${sub.alimento_nome}-${idx}`}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-nutri-border bg-nutri-card p-2.5"
                >
                  <div>
                    <p className="text-xs font-bold text-nutri-text">
                      {sub.alimento_nome}
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold tabular-nums text-nutri-primary">
                      {formatNumber(sub.quantidade_g, 0)}g · {sub.medida_caseira}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-nutri-muted">
                      {sub.motivo_equivalencia}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => salvarSubstituicao(sub)}
                      disabled={jaSalva}
                      className="h-7 flex-1 px-2 text-[11px]"
                    >
                      {jaSalva ? (
                        <>
                          <Check className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                          Salva
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                          Salvar opção
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => trocarAlimentoPrincipal(sub)}
                      className="h-7 flex-1 px-2 text-[11px]"
                    >
                      <RefreshCw className="h-3 w-3" strokeWidth={1.75} aria-hidden />
                      Trocar
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export function MealCard({
  refeicao,
  isFirst,
  isLast,
  restricoesAlimentares,
  alergias,
  onUpdateMeal,
  onMoveMeal,
  onRemoveMeal,
  onOpenFoodModal,
  onUpdateItem,
  onRemoveItem,
}: MealCardProps) {
  const subtotal = calcularTotaisItens(refeicao.itens)

  return (
    <Card>
      <CardHeader className="gap-3 border-b border-nutri-border/80 pb-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <Clock
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-nutri-muted"
                strokeWidth={1.75}
                aria-hidden
              />
              <Input
                type="time"
                value={refeicao.horario}
                onChange={(event) =>
                  onUpdateMeal(refeicao.id, {
                    horario: event.target.value || '08:00',
                  })
                }
                aria-label={`Horário da refeição ${refeicao.nome}`}
                className="h-9 w-28 pl-8 text-xs font-semibold tabular-nums"
              />
            </div>

            <Input
              value={refeicao.nome}
              onChange={(event) =>
                onUpdateMeal(refeicao.id, { nome: event.target.value })
              }
              placeholder="Nome da refeição"
              aria-label="Nome da refeição"
              className="h-9 min-w-[180px] flex-1 text-sm font-bold sm:max-w-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <Badge tone="primary" className="tabular-nums">
              {formatInteger(subtotal.calorias_kcal)} kcal · P{' '}
              {formatNumber(subtotal.proteina_g, 1)}g · C{' '}
              {formatNumber(subtotal.carboidrato_g, 1)}g · G{' '}
              {formatNumber(subtotal.gordura_g, 1)}g
            </Badge>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onMoveMeal(refeicao.id, 'up')}
                disabled={isFirst}
                aria-label="Subir refeição"
                className="h-8 w-8"
              >
                <ArrowUp className="h-4 w-4" strokeWidth={1.75} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onMoveMeal(refeicao.id, 'down')}
                disabled={isLast}
                aria-label="Descer refeição"
                className="h-8 w-8"
              >
                <ArrowDown className="h-4 w-4" strokeWidth={1.75} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => onRemoveMeal(refeicao.id)}
                aria-label={`Remover refeição ${refeicao.nome}`}
                className="h-8 w-8 text-nutri-muted hover:bg-[#fde8e8] hover:text-nutri-error"
              >
                <Trash2 className="h-4 w-4" strokeWidth={1.75} />
              </Button>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3 pt-4">
        {refeicao.itens.length === 0 ? (
          <p className="rounded-xl border border-dashed border-nutri-border bg-nutri-bg/50 px-3 py-5 text-center text-xs text-nutri-muted">
            Nenhum alimento adicionado nesta refeição ainda.
          </p>
        ) : (
          <div className="space-y-2.5">
            {refeicao.itens.map((item) => (
              <MealItemRow
                key={item.id}
                item={item}
                restricoesAlimentares={restricoesAlimentares}
                alergias={alergias}
                onUpdate={(updater) =>
                  onUpdateItem(refeicao.id, item.id, updater)
                }
                onRemove={() => onRemoveItem(refeicao.id, item.id)}
              />
            ))}
          </div>
        )}

        <div className="flex flex-col gap-2.5 border-t border-nutri-border/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            value={refeicao.observacoes ?? ''}
            onChange={(event) =>
              onUpdateMeal(refeicao.id, {
                observacoes: event.target.value || null,
              })
            }
            placeholder="Observações da refeição (opcional, ex.: consumir 30 min antes do treino)"
            aria-label={`Observações de ${refeicao.nome}`}
            className="h-9 flex-1 text-xs"
          />

          <Button
            variant="secondary"
            size="sm"
            onClick={() => onOpenFoodModal(refeicao.id)}
            className="shrink-0"
          >
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Adicionar alimento TACO
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
