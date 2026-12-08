'use client'

import { useEffect, useId, useState } from 'react'
import { AlertTriangle, Check, Loader2, Sparkles, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { ValoresNutricionais } from '@/lib/nutrition/calculations'
import { formatInteger, formatNumber } from '@/lib/utils'
import type { PacienteRow } from '@/types/database'
import type { MealPlanRefeicao } from '@/types/nutrition'

interface SugerirPlanoResponse {
  orientacoes_gerais: string
  refeicoes: MealPlanRefeicao[]
  totais: ValoresNutricionais
}

interface AiSuggestDialogProps {
  open: boolean
  paciente: PacienteRow
  metas: {
    meta_calorica_kcal: number
    meta_proteina_g: number
    meta_carboidrato_g: number
    meta_gordura_g: number
  }
  orientacoesAtuais: string
  onClose: () => void
  onApply: (payload: {
    refeicoes: MealPlanRefeicao[]
    orientacoes_gerais: string
    substituirOrientacoes: boolean
  }) => void
}

export function AiSuggestDialog({
  open,
  paciente,
  metas,
  orientacoesAtuais,
  onClose,
  onApply,
}: AiSuggestDialogProps) {
  const titleId = useId()
  const [numeroRefeicoes, setNumeroRefeicoes] = useState(5)
  const [observacoesExtras, setObservacoesExtras] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [sugestao, setSugestao] = useState<SugerirPlanoResponse | null>(null)
  const [substituirOrientacoes, setSubstituirOrientacoes] = useState(
    !orientacoesAtuais.trim(),
  )

  useEffect(() => {
    if (!open) return
    setSubstituirOrientacoes(!orientacoesAtuais.trim())
  }, [open, orientacoesAtuais])

  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !loading) onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open, loading, onClose])

  async function gerarSugestao() {
    setLoading(true)
    setErro(null)

    try {
      const response = await fetch('/api/ia/sugerir-plano', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paciente: {
            nome: paciente.nome,
            sexo: paciente.sexo,
            data_nascimento: paciente.data_nascimento,
            objetivo: paciente.objetivo,
            restricoes_alimentares: paciente.restricoes_alimentares,
            alergias: paciente.alergias,
            preferencias: paciente.preferencias,
          },
          metas: {
            meta_calorica_kcal: metas.meta_calorica_kcal,
            meta_proteina_g: metas.meta_proteina_g,
            meta_carboidrato_g: metas.meta_carboidrato_g,
            meta_gordura_g: metas.meta_gordura_g,
          },
          numero_refeicoes: numeroRefeicoes,
          observacoes_extras: observacoesExtras.trim() || undefined,
        }),
      })

      const json = (await response.json().catch(() => null)) as
        | (SugerirPlanoResponse & { error?: string })
        | null

      if (!response.ok) {
        if (response.status === 503) {
          setErro(
            json?.error ||
              'GROQ_API_KEY não está configurada no ambiente. Configure a chave para usar a sugestão por IA.',
          )
          return
        }

        if (response.status >= 500) {
          setErro(
            json?.error ||
              'O serviço de IA retornou um erro interno. Tente novamente em instantes.',
          )
          return
        }

        setErro(json?.error || 'Não foi possível gerar a sugestão com IA.')
        return
      }

      if (!json || !Array.isArray(json.refeicoes)) {
        setErro('Resposta inesperada da IA ao gerar cardápio.')
        return
      }

      setSugestao(json)
    } catch {
      setErro('Falha de conexão ao consultar a IA.')
    } finally {
      setLoading(false)
    }
  }

  function handleAplicar() {
    if (!sugestao) return
    onApply({
      refeicoes: sugestao.refeicoes,
      orientacoes_gerais: sugestao.orientacoes_gerais,
      substituirOrientacoes:
        substituirOrientacoes || !orientacoesAtuais.trim(),
    })
    onClose()
  }

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-nutri-text/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget && !loading) onClose()
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-card border border-nutri-border bg-white shadow-float">
        <div className="flex items-start justify-between gap-3 border-b border-nutri-border px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 id={titleId} className="text-base font-extrabold text-nutri-text">
                Gerar cardápio com IA
              </h2>
              <Badge tone="ai">
                <Sparkles className="h-3 w-3" aria-hidden />
                Groq + TACO
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-nutri-muted">
              A IA sugere alimentos do catálogo TACO respeitando metas,
              restrições e alergias de {paciente.nome}.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={loading}
            aria-label="Fechar assistente de IA"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 scrollbar-thin">
          <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
            <div className="space-y-1.5">
              <Label htmlFor="ia-num-refeicoes">Nº de refeições</Label>
              <Select
                id="ia-num-refeicoes"
                value={String(numeroRefeicoes)}
                onChange={(event) => setNumeroRefeicoes(Number(event.target.value))}
                disabled={loading}
              >
                {[3, 4, 5, 6, 7].map((n) => (
                  <option key={n} value={n}>
                    {n} refeições
                  </option>
                ))}
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ia-obs-extras">Observações clínicas extras</Label>
              <Textarea
                id="ia-obs-extras"
                rows={2}
                value={observacoesExtras}
                onChange={(event) => setObservacoesExtras(event.target.value)}
                placeholder="Ex.: Priorizar café da manhã prático, evitar lácteos no almoço..."
                disabled={loading}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-nutri-border bg-nutri-bg/60 px-3.5 py-2.5 text-xs text-nutri-muted">
            <span>
              Metas consideradas:{' '}
              <strong className="text-nutri-text">
                {formatInteger(metas.meta_calorica_kcal)} kcal
              </strong>{' '}
              · P {formatNumber(metas.meta_proteina_g, 0)}g · C{' '}
              {formatNumber(metas.meta_carboidrato_g, 0)}g · G{' '}
              {formatNumber(metas.meta_gordura_g, 0)}g
            </span>
            <Button
              size="sm"
              onClick={gerarSugestao}
              disabled={loading}
              className="shrink-0 bg-nutri-ai hover:bg-[#0d625b]"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                  Gerando...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" aria-hidden />
                  {sugestao ? 'Gerar novamente' : 'Gerar sugestão'}
                </>
              )}
            </Button>
          </div>

          {erro && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-nutri-error/30 bg-[#fee2e2] px-4 py-3 text-xs text-[#991b1b]"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <p className="leading-relaxed">{erro}</p>
            </div>
          )}

          {sugestao && (
            <div className="space-y-3 rounded-xl border border-nutri-border bg-nutri-bg/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-nutri-text">
                  Prévia calculada pela Tabela TACO
                </p>
                <p className="text-xs font-semibold tabular-nums text-nutri-primary">
                  {formatInteger(sugestao.totais.calorias_kcal)} kcal · P{' '}
                  {formatNumber(sugestao.totais.proteina_g, 1)}g · C{' '}
                  {formatNumber(sugestao.totais.carboidrato_g, 1)}g · G{' '}
                  {formatNumber(sugestao.totais.gordura_g, 1)}g · Fibra{' '}
                  {formatNumber(sugestao.totais.fibra_g, 1)}g
                </p>
              </div>

              <div className="max-h-60 space-y-2 overflow-y-auto pr-1 scrollbar-thin">
                {sugestao.refeicoes.map((refeicao, idx) => (
                  <div
                    key={`${refeicao.nome}-${idx}`}
                    className="rounded-lg border border-nutri-border bg-white px-3 py-2.5"
                  >
                    <p className="text-xs font-bold text-nutri-primary">
                      {refeicao.horario} — {refeicao.nome}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-xs text-nutri-text">
                      {refeicao.itens.map((item, itemIdx) => (
                        <li
                          key={`${item.alimento_nome}-${itemIdx}`}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="truncate">
                            {item.alimento_nome} ({formatNumber(item.quantidade_g, 0)}g
                            {item.medida_caseira ? ` · ${item.medida_caseira}` : ''})
                          </span>
                          <span className="shrink-0 text-[11px] tabular-nums text-nutri-muted">
                            {formatInteger(item.calorias_kcal)} kcal
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {sugestao.orientacoes_gerais && (
                <div className="rounded-lg border border-nutri-border bg-white p-3">
                  <p className="nutri-label">Orientações sugeridas</p>
                  <p className="mt-1 text-xs leading-relaxed text-nutri-text">
                    {sugestao.orientacoes_gerais}
                  </p>
                  {orientacoesAtuais.trim() && (
                    <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-nutri-muted">
                      <input
                        type="checkbox"
                        checked={substituirOrientacoes}
                        onChange={(event) =>
                          setSubstituirOrientacoes(event.target.checked)
                        }
                        className="h-4 w-4 accent-nutri-primary"
                      />
                      Substituir orientações gerais atuais do plano
                    </label>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-nutri-border px-5 py-3.5">
          <p className="text-[11px] text-nutri-muted">
            Aplicar substitui as refeições no editor local até você salvar.
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              size="sm"
              onClick={handleAplicar}
              disabled={!sugestao || loading}
            >
              <Check className="h-4 w-4" aria-hidden />
              Aplicar no plano
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
