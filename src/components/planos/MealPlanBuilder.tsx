'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Loader2,
  Plus,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react'
import { AiSuggestDialog } from '@/components/planos/AiSuggestDialog'
import { DuplicatePlanButton } from '@/components/planos/DuplicatePlanButton'
import { ExportActions } from '@/components/planos/ExportActions'
import { MacroSummaryBar } from '@/components/planos/MacroSummaryBar'
import {
  MealCard,
  type BuilderRefeicao,
  type BuilderRefeicaoItem,
} from '@/components/planos/MealCard'
import {
  TacoFoodSearchModal,
  type NovoItemRefeicao,
} from '@/components/planos/TacoFoodSearchModal'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import {
  calcularTotaisItens,
  LABELS_OBJETIVO,
} from '@/lib/nutrition/calculations'
import type { PlanoCompleto, RefeicaoComItens } from '@/lib/planos/data'
import { calculateAge, formatDate, formatInteger, formatNumber } from '@/lib/utils'
import type {
  PerfilNutricionistaRow,
  PlanoAlimentarRow,
} from '@/types/database'
import type { MealPlanRefeicao, StatusPlano } from '@/types/nutrition'

interface MealPlanBuilderProps {
  initialData: PlanoCompleto
  perfil: PerfilNutricionistaRow | null
}

function createLocalId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function normalizeHorario(horario: string | null | undefined): string {
  const trimmed = (horario ?? '').trim()
  if (/^\d{2}:\d{2}$/.test(trimmed)) return trimmed
  const match = trimmed.match(/^(\d{1,2}):(\d{2})/)
  if (!match) return '08:00'
  return `${match[1].padStart(2, '0')}:${match[2]}`
}

function mapRefeicoesFromServer(
  refeicoes: RefeicaoComItens[],
): BuilderRefeicao[] {
  return refeicoes.map((refeicao, index) => ({
    id: refeicao.id,
    nome: refeicao.nome,
    horario: normalizeHorario(refeicao.horario),
    ordem: refeicao.ordem ?? index,
    observacoes: refeicao.observacoes ?? null,
    itens: (refeicao.itens ?? []).map((item, itemIndex) => ({
      id: item.id,
      taco_id: item.taco_id ?? null,
      alimento_nome: item.alimento_nome,
      categoria_taco: item.categoria_taco ?? null,
      quantidade_g: Number(item.quantidade_g),
      medida_caseira: item.medida_caseira ?? null,
      calorias_kcal: Number(item.calorias_kcal),
      proteina_g: Number(item.proteina_g),
      carboidrato_g: Number(item.carboidrato_g),
      gordura_g: Number(item.gordura_g),
      fibra_g: Number(item.fibra_g ?? 0),
      substituicoes: Array.isArray(item.substituicoes) ? item.substituicoes : [],
      ordem: item.ordem ?? itemIndex,
    })),
  }))
}

export function MealPlanBuilder({ initialData, perfil }: MealPlanBuilderProps) {
  const router = useRouter()
  const { paciente } = initialData

  const [planoBase, setPlanoBase] = useState<PlanoAlimentarRow>(initialData.plano)
  const [titulo, setTitulo] = useState(initialData.plano.titulo)
  const [status, setStatus] = useState<StatusPlano>(initialData.plano.status)
  const [dataInicio, setDataInicio] = useState(initialData.plano.data_inicio ?? '')
  const [dataFim, setDataFim] = useState(initialData.plano.data_fim ?? '')
  const [orientacoesGerais, setOrientacoesGerais] = useState(
    initialData.plano.orientacoes_gerais ?? '',
  )
  const [geradoPorIa, setGeradoPorIa] = useState(initialData.plano.gerado_por_ia)

  const [metaCalorica, setMetaCalorica] = useState(
    String(Math.round(Number(initialData.plano.meta_calorica_kcal))),
  )
  const [metaProteina, setMetaProteina] = useState(
    String(Number(initialData.plano.meta_proteina_g)),
  )
  const [metaCarboidrato, setMetaCarboidrato] = useState(
    String(Number(initialData.plano.meta_carboidrato_g)),
  )
  const [metaGordura, setMetaGordura] = useState(
    String(Number(initialData.plano.meta_gordura_g)),
  )
  const [metaFibra, setMetaFibra] = useState(
    String(Number(initialData.plano.meta_fibra_g ?? 25)),
  )

  const [refeicoes, setRefeicoes] = useState<BuilderRefeicao[]>(() =>
    mapRefeicoesFromServer(initialData.refeicoes),
  )

  const [foodModalMealId, setFoodModalMealId] = useState<string | null>(null)
  const [aiDialogOpen, setAiDialogOpen] = useState(false)

  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [saveMessage, setSaveMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const metasNumericas = useMemo(() => {
    const parsePositive = (raw: string, fallback: number) => {
      const n = Number(raw.replace(',', '.'))
      return Number.isFinite(n) && n > 0 ? n : fallback
    }
    const parseNonNegative = (raw: string, fallback: number) => {
      const n = Number(raw.replace(',', '.'))
      return Number.isFinite(n) && n >= 0 ? n : fallback
    }

    return {
      meta_calorica_kcal: Math.round(
        parsePositive(metaCalorica, planoBase.meta_calorica_kcal),
      ),
      meta_proteina_g: parsePositive(metaProteina, planoBase.meta_proteina_g),
      meta_carboidrato_g: parsePositive(
        metaCarboidrato,
        planoBase.meta_carboidrato_g,
      ),
      meta_gordura_g: parsePositive(metaGordura, planoBase.meta_gordura_g),
      meta_fibra_g: parseNonNegative(metaFibra, planoBase.meta_fibra_g),
    }
  }, [
    metaCalorica,
    metaProteina,
    metaCarboidrato,
    metaGordura,
    metaFibra,
    planoBase,
  ])

  const totais = useMemo(
    () => calcularTotaisItens(refeicoes.flatMap((r) => r.itens)),
    [refeicoes],
  )

  const planoParaExportacao: PlanoAlimentarRow = useMemo(
    () => ({
      ...planoBase,
      titulo: titulo.trim() || planoBase.titulo,
      status,
      data_inicio: dataInicio.trim() || null,
      data_fim: dataFim.trim() || null,
      orientacoes_gerais: orientacoesGerais.trim() || null,
      gerado_por_ia: geradoPorIa,
      meta_calorica_kcal: metasNumericas.meta_calorica_kcal,
      meta_proteina_g: metasNumericas.meta_proteina_g,
      meta_carboidrato_g: metasNumericas.meta_carboidrato_g,
      meta_gordura_g: metasNumericas.meta_gordura_g,
      meta_fibra_g: metasNumericas.meta_fibra_g,
      total_calorias_kcal: totais.calorias_kcal,
      total_proteina_g: totais.proteina_g,
      total_carboidrato_g: totais.carboidrato_g,
      total_gordura_g: totais.gordura_g,
      total_fibra_g: totais.fibra_g,
    }),
    [
      planoBase,
      titulo,
      status,
      dataInicio,
      dataFim,
      orientacoesGerais,
      geradoPorIa,
      metasNumericas,
      totais,
    ],
  )

  function marcarAlterado() {
    setDirty(true)
    setSaveMessage(null)
    setErrorMessage(null)
  }

  function handleAddMeal() {
    marcarAlterado()
    setRefeicoes((prev) => [
      ...prev,
      {
        id: createLocalId(),
        nome: `Refeição ${prev.length + 1}`,
        horario: '12:00',
        ordem: prev.length,
        observacoes: null,
        itens: [],
      },
    ])
  }

  function handleUpdateMeal(
    mealId: string,
    patch: Partial<Pick<BuilderRefeicao, 'nome' | 'horario' | 'observacoes'>>,
  ) {
    marcarAlterado()
    setRefeicoes((prev) =>
      prev.map((meal) => (meal.id === mealId ? { ...meal, ...patch } : meal)),
    )
  }

  function handleMoveMeal(mealId: string, direction: 'up' | 'down') {
    marcarAlterado()
    setRefeicoes((prev) => {
      const index = prev.findIndex((m) => m.id === mealId)
      if (index === -1) return prev
      const targetIndex = direction === 'up' ? index - 1 : index + 1
      if (targetIndex < 0 || targetIndex >= prev.length) return prev

      const next = [...prev]
      const [moved] = next.splice(index, 1)
      next.splice(targetIndex, 0, moved)
      return next.map((meal, idx) => ({ ...meal, ordem: idx }))
    })
  }

  function handleRemoveMeal(mealId: string) {
    marcarAlterado()
    setRefeicoes((prev) =>
      prev
        .filter((meal) => meal.id !== mealId)
        .map((meal, idx) => ({ ...meal, ordem: idx })),
    )
  }

  function handleAddFoodItem(novoItem: NovoItemRefeicao) {
    if (!foodModalMealId) return
    marcarAlterado()
    setRefeicoes((prev) =>
      prev.map((meal) => {
        if (meal.id !== foodModalMealId) return meal
        const itemComId: BuilderRefeicaoItem = {
          ...novoItem,
          id: createLocalId(),
          ordem: meal.itens.length,
        }
        return { ...meal, itens: [...meal.itens, itemComId] }
      }),
    )
  }

  function handleUpdateItem(
    mealId: string,
    itemId: string,
    updater: (item: BuilderRefeicaoItem) => BuilderRefeicaoItem,
  ) {
    marcarAlterado()
    setRefeicoes((prev) =>
      prev.map((meal) =>
        meal.id === mealId
          ? {
              ...meal,
              itens: meal.itens.map((item) =>
                item.id === itemId ? updater(item) : item,
              ),
            }
          : meal,
      ),
    )
  }

  function handleRemoveItem(mealId: string, itemId: string) {
    marcarAlterado()
    setRefeicoes((prev) =>
      prev.map((meal) =>
        meal.id === mealId
          ? {
              ...meal,
              itens: meal.itens
                .filter((item) => item.id !== itemId)
                .map((item, idx) => ({ ...item, ordem: idx })),
            }
          : meal,
      ),
    )
  }

  function handleApplyAiPlan(payload: {
    refeicoes: MealPlanRefeicao[]
    orientacoes_gerais: string
    substituirOrientacoes: boolean
  }) {
    marcarAlterado()
    setGeradoPorIa(true)

    const novasRefeicoes: BuilderRefeicao[] = payload.refeicoes.map(
      (refeicao, index) => ({
        id: createLocalId(),
        nome: refeicao.nome,
        horario: normalizeHorario(refeicao.horario),
        ordem: index,
        observacoes: refeicao.observacoes ?? null,
        itens: refeicao.itens.map((item, itemIdx) => ({
          id: createLocalId(),
          taco_id: item.taco_id ?? null,
          alimento_nome: item.alimento_nome,
          categoria_taco: item.categoria_taco ?? null,
          quantidade_g: Number(item.quantidade_g),
          medida_caseira: item.medida_caseira ?? null,
          calorias_kcal: Number(item.calorias_kcal),
          proteina_g: Number(item.proteina_g),
          carboidrato_g: Number(item.carboidrato_g),
          gordura_g: Number(item.gordura_g),
          fibra_g: Number(item.fibra_g ?? 0),
          substituicoes: [],
          ordem: itemIdx,
        })),
      }),
    )

    setRefeicoes(novasRefeicoes)

    if (payload.substituirOrientacoes && payload.orientacoes_gerais) {
      setOrientacoesGerais(payload.orientacoes_gerais)
    }
  }

  async function handleSave() {
    if (titulo.trim().length < 2) {
      setErrorMessage('O título do plano deve ter pelo menos 2 caracteres.')
      return
    }

    setSaving(true)
    setErrorMessage(null)
    setSaveMessage(null)

    const payload = {
      titulo: titulo.trim(),
      status,
      data_inicio: dataInicio.trim() || null,
      data_fim: dataFim.trim() || null,
      orientacoes_gerais: orientacoesGerais.trim() || null,
      gerado_por_ia: geradoPorIa,
      meta_calorica_kcal: metasNumericas.meta_calorica_kcal,
      meta_proteina_g: metasNumericas.meta_proteina_g,
      meta_carboidrato_g: metasNumericas.meta_carboidrato_g,
      meta_gordura_g: metasNumericas.meta_gordura_g,
      meta_fibra_g: metasNumericas.meta_fibra_g,
      refeicoes: refeicoes.map((refeicao, index) => ({
        nome: refeicao.nome.trim() || `Refeição ${index + 1}`,
        horario: normalizeHorario(refeicao.horario),
        ordem: index,
        observacoes: refeicao.observacoes?.trim() || null,
        itens: refeicao.itens.map((item, itemIdx) => ({
          taco_id: item.taco_id ?? null,
          alimento_nome: item.alimento_nome.trim(),
          categoria_taco: item.categoria_taco ?? null,
          quantidade_g: Math.max(0.1, Number(item.quantidade_g)),
          medida_caseira: item.medida_caseira?.trim() || null,
          calorias_kcal: Math.max(0, Number(item.calorias_kcal)),
          proteina_g: Math.max(0, Number(item.proteina_g)),
          carboidrato_g: Math.max(0, Number(item.carboidrato_g)),
          gordura_g: Math.max(0, Number(item.gordura_g)),
          fibra_g: Math.max(0, Number(item.fibra_g)),
          substituicoes: item.substituicoes.map((sub) => ({
            alimento_nome: sub.alimento_nome.trim(),
            quantidade_g: Math.max(0.1, Number(sub.quantidade_g)),
            ...(sub.medida_caseira?.trim()
              ? { medida_caseira: sub.medida_caseira.trim() }
              : {}),
            ...(sub.motivo_equivalencia?.trim()
              ? { motivo_equivalencia: sub.motivo_equivalencia.trim() }
              : {}),
          })),
          ordem: itemIdx,
        })),
      })),
    }

    try {
      const response = await fetch(`/api/planos/${planoBase.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const json = (await response.json().catch(() => null)) as
        | (PlanoCompleto & { error?: string })
        | null

      if (!response.ok || !json?.plano) {
        setErrorMessage(json?.error || 'Não foi possível salvar o plano alimentar.')
        return
      }

      setPlanoBase(json.plano)
      setTitulo(json.plano.titulo)
      setStatus(json.plano.status)
      setDataInicio(json.plano.data_inicio ?? '')
      setDataFim(json.plano.data_fim ?? '')
      setOrientacoesGerais(json.plano.orientacoes_gerais ?? '')
      setGeradoPorIa(json.plano.gerado_por_ia)
      setMetaCalorica(String(Math.round(Number(json.plano.meta_calorica_kcal))))
      setMetaProteina(String(Number(json.plano.meta_proteina_g)))
      setMetaCarboidrato(String(Number(json.plano.meta_carboidrato_g)))
      setMetaGordura(String(Number(json.plano.meta_gordura_g)))
      setMetaFibra(String(Number(json.plano.meta_fibra_g ?? 25)))
      setRefeicoes(mapRefeicoesFromServer(json.refeicoes))
      setDirty(false)
      setSaveMessage('Alterações salvas com sucesso.')
      router.refresh()
    } catch {
      setErrorMessage('Falha de conexão ao salvar alterações.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeletePlan() {
    const confirmado = window.confirm(
      `Excluir o plano "${titulo || planoBase.titulo}"? Esta ação removerá todas as refeições e não pode ser desfeita.`,
    )
    if (!confirmado) return

    setDeleting(true)
    setErrorMessage(null)

    try {
      const response = await fetch(`/api/planos/${planoBase.id}`, {
        method: 'DELETE',
      })
      const json = (await response.json().catch(() => null)) as
        | { success?: boolean; error?: string }
        | null

      if (!response.ok) {
        setErrorMessage(json?.error || 'Não foi possível excluir o plano.')
        return
      }

      router.push('/planos')
      router.refresh()
    } catch {
      setErrorMessage('Falha de conexão ao excluir o plano.')
    } finally {
      setDeleting(false)
    }
  }

  const activeMeal = refeicoes.find((r) => r.id === foodModalMealId)

  return (
    <div className="space-y-5">
      {/* Navegação e barra de ações */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/planos"
          className="inline-flex items-center gap-1 text-xs font-semibold text-nutri-muted transition-colors hover:text-nutri-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden />
          Voltar para planos alimentares
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          {dirty && (
            <Badge tone="alert">Alterações não salvas</Badge>
          )}
          {saveMessage && !dirty && (
            <Badge tone="success">
              <Check className="h-3 w-3" strokeWidth={1.75} aria-hidden />
              {saveMessage}
            </Badge>
          )}
          {geradoPorIa && (
            <Badge tone="ai">
              <Sparkles className="h-3 w-3" strokeWidth={1.75} aria-hidden />
              Sugestão automática
            </Badge>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setAiDialogOpen(true)}
            className="border-nutri-ai/40 text-nutri-ai hover:border-nutri-ai hover:bg-[#e6f7f5]/70 hover:text-nutri-ai"
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Sugerir cardápio
          </Button>

          <DuplicatePlanButton
            planoId={planoBase.id}
            planoTitulo={titulo || planoBase.titulo}
            pacienteId={paciente.id}
            pacienteNome={paciente.nome}
            hasUnsavedChanges={dirty}
          />

          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving || deleting}
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden />
                Salvando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                Salvar alterações
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleDeletePlan}
            disabled={saving || deleting}
            className="text-nutri-error hover:border-nutri-error hover:text-nutri-error"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} aria-hidden />
            ) : (
              <Trash2 className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            )}
            Excluir plano
          </Button>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-card border border-nutri-error/30 bg-[#fde8e8] px-4 py-3 text-sm text-[#991b1b]"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden />
          <p>{errorMessage}</p>
        </div>
      )}

      {/* Resumo clínico rápido do paciente */}
      <Card>
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-nutri-surface text-nutri-primary">
                <User className="h-4 w-4" strokeWidth={1.75} aria-hidden />
              </span>
              <h2 className="text-base font-bold tracking-[-0.02em] text-nutri-text">
                {paciente.nome}
              </h2>
              <Badge tone="primary">{LABELS_OBJETIVO[paciente.objetivo]}</Badge>
              <span className="text-xs tabular-nums text-nutri-muted">
                {calculateAge(paciente.data_nascimento)} anos · Atualizado em{' '}
                {formatDate(planoBase.updated_at)}
              </span>
            </div>

            {(paciente.restricoes_alimentares.length > 0 ||
              paciente.alergias.length > 0 ||
              paciente.preferencias) && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {paciente.restricoes_alimentares.map((rest) => (
                  <Badge key={`rest-${rest}`} tone="alert">
                    Restrição: {rest}
                  </Badge>
                ))}
                {paciente.alergias.map((alergia) => (
                  <Badge key={`alergia-${alergia}`} tone="error">
                    Alergia: {alergia}
                  </Badge>
                ))}
                {paciente.preferencias && (
                  <span className="text-xs text-nutri-muted">
                    Preferências: {paciente.preferencias}
                  </span>
                )}
              </div>
            )}
          </div>

          <Link
            href={`/pacientes/${paciente.id}`}
            className="shrink-0 text-xs font-semibold text-nutri-primary underline-offset-4 hover:underline"
          >
            Abrir prontuário completo
          </Link>
        </CardContent>
      </Card>

      {/* Painel sticky de aderência nutricional em tempo real */}
      <MacroSummaryBar totais={totais} metas={metasNumericas} />

      {/* Título, status, ajustes progressivos e exportação */}
      <Card>
        <CardHeader>
          <CardTitle>Plano e entrega</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="plano-titulo">Título do plano</Label>
              <Input
                id="plano-titulo"
                value={titulo}
                onChange={(event) => {
                  setTitulo(event.target.value)
                  marcarAlterado()
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="plano-status">Status</Label>
              <Select
                id="plano-status"
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as StatusPlano)
                  marcarAlterado()
                }}
              >
                <option value="rascunho">Rascunho</option>
                <option value="ativo">Ativo</option>
                <option value="arquivado">Arquivado</option>
              </Select>
            </div>
          </div>

          <details className="group rounded-xl border border-nutri-border bg-nutri-bg/50">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-semibold text-nutri-text select-none transition-colors hover:text-nutri-primary [&::-webkit-details-marker]:hidden">
              <span className="inline-flex items-center gap-2">
                <SlidersHorizontal
                  className="h-4 w-4 text-nutri-primary"
                  strokeWidth={1.75}
                  aria-hidden
                />
                <span>Ajustar metas e vigência</span>
              </span>

              <span className="flex items-center gap-2 text-[11px] font-medium tabular-nums text-nutri-muted">
                <span className="hidden sm:inline">
                  {formatInteger(metasNumericas.meta_calorica_kcal)} kcal · P{' '}
                  {formatNumber(metasNumericas.meta_proteina_g, 0)}g · C{' '}
                  {formatNumber(metasNumericas.meta_carboidrato_g, 0)}g · G{' '}
                  {formatNumber(metasNumericas.meta_gordura_g, 0)}g
                </span>
                <ChevronDown
                  className="h-4 w-4 text-nutri-muted transition-transform duration-150 nutri-spring group-open:rotate-180"
                  strokeWidth={1.75}
                  aria-hidden
                />
              </span>
            </summary>

            <div className="space-y-4 border-t border-nutri-border/80 p-4">
              <div>
                <p className="nutri-label mb-2">Vigência</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:max-w-md">
                  <div className="space-y-1.5">
                    <Label htmlFor="plano-inicio">Início</Label>
                    <Input
                      id="plano-inicio"
                      type="date"
                      value={dataInicio}
                      onChange={(event) => {
                        setDataInicio(event.target.value)
                        marcarAlterado()
                      }}
                      className="tabular-nums"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="plano-fim">Fim</Label>
                    <Input
                      id="plano-fim"
                      type="date"
                      value={dataFim}
                      onChange={(event) => {
                        setDataFim(event.target.value)
                        marcarAlterado()
                      }}
                      className="tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div>
                <p className="nutri-label mb-2">Metas nutricionais diárias</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="space-y-1">
                    <Label htmlFor="meta-kcal">Meta kcal</Label>
                    <Input
                      id="meta-kcal"
                      type="number"
                      min={1}
                      value={metaCalorica}
                      onChange={(event) => {
                        setMetaCalorica(event.target.value)
                        marcarAlterado()
                      }}
                      className="h-9 text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="meta-p">Proteína (g)</Label>
                    <Input
                      id="meta-p"
                      type="number"
                      min={1}
                      step="0.1"
                      value={metaProteina}
                      onChange={(event) => {
                        setMetaProteina(event.target.value)
                        marcarAlterado()
                      }}
                      className="h-9 text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="meta-c">Carboidrato (g)</Label>
                    <Input
                      id="meta-c"
                      type="number"
                      min={1}
                      step="0.1"
                      value={metaCarboidrato}
                      onChange={(event) => {
                        setMetaCarboidrato(event.target.value)
                        marcarAlterado()
                      }}
                      className="h-9 text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="meta-g">Gordura (g)</Label>
                    <Input
                      id="meta-g"
                      type="number"
                      min={1}
                      step="0.1"
                      value={metaGordura}
                      onChange={(event) => {
                        setMetaGordura(event.target.value)
                        marcarAlterado()
                      }}
                      className="h-9 text-xs tabular-nums"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="meta-f">Fibras (g)</Label>
                    <Input
                      id="meta-f"
                      type="number"
                      min={0}
                      step="0.1"
                      value={metaFibra}
                      onChange={(event) => {
                        setMetaFibra(event.target.value)
                        marcarAlterado()
                      }}
                      className="h-9 text-xs tabular-nums"
                    />
                  </div>
                </div>
              </div>
            </div>
          </details>

          {/* Barra de exportação */}
          <div className="border-t border-nutri-border/80 pt-4">
            <p className="nutri-label mb-2">Entrega e exportação</p>
            <ExportActions
              plano={planoParaExportacao}
              paciente={paciente}
              refeicoes={refeicoes}
              perfil={perfil}
            />
          </div>
        </CardContent>
      </Card>

      {/* Lista de refeições */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold tracking-[-0.02em] tabular-nums text-nutri-text">
              Refeições do plano ({refeicoes.length})
            </h3>
            <p className="text-xs text-nutri-muted">
              Adicione alimentos da Tabela TACO, ajuste as porções ou gere
              opções de substituição.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={handleAddMeal}>
            <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
            Nova refeição
          </Button>
        </div>

        {refeicoes.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
              <p className="text-sm font-semibold text-nutri-text">
                Nenhuma refeição cadastrada neste plano.
              </p>
              <p className="max-w-md text-xs text-nutri-muted">
                Crie uma refeição manualmente ou gere uma sugestão inicial de
                cardápio com base na Tabela TACO.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" onClick={handleAddMeal}>
                  <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                  Nova refeição
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setAiDialogOpen(true)}
                >
                  <Sparkles className="h-4 w-4" strokeWidth={1.75} aria-hidden />
                  Sugerir cardápio
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {refeicoes.map((refeicao, index) => (
              <MealCard
                key={refeicao.id}
                refeicao={refeicao}
                isFirst={index === 0}
                isLast={index === refeicoes.length - 1}
                restricoesAlimentares={paciente.restricoes_alimentares}
                alergias={paciente.alergias}
                onUpdateMeal={handleUpdateMeal}
                onMoveMeal={handleMoveMeal}
                onRemoveMeal={handleRemoveMeal}
                onOpenFoodModal={(mealId) => setFoodModalMealId(mealId)}
                onUpdateItem={handleUpdateItem}
                onRemoveItem={handleRemoveItem}
              />
            ))}
          </div>
        )}
      </div>

      {/* Orientações gerais */}
      <Card>
        <CardHeader>
          <CardTitle>Orientações gerais e hidratação</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            rows={4}
            value={orientacoesGerais}
            onChange={(event) => {
              setOrientacoesGerais(event.target.value)
              marcarAlterado()
            }}
            placeholder="Registre metas de hidratação, orientações de preparo, flexibilidade alimentar e observações finais para o paciente..."
          />
        </CardContent>
      </Card>

      {/* Modais */}
      <TacoFoodSearchModal
        open={foodModalMealId !== null}
        mealName={activeMeal?.nome}
        onClose={() => setFoodModalMealId(null)}
        onAddItem={handleAddFoodItem}
      />

      <AiSuggestDialog
        open={aiDialogOpen}
        paciente={paciente}
        metas={metasNumericas}
        orientacoesAtuais={orientacoesGerais}
        onClose={() => setAiDialogOpen(false)}
        onApply={handleApplyAiPlan}
      />
    </div>
  )
}
